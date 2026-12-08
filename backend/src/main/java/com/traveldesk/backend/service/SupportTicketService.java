package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.support.SupportTicketCreateRequest;
import com.traveldesk.backend.dto.support.SupportTicketDetailsResponse;
import com.traveldesk.backend.dto.support.SupportTicketMessageRequest;
import com.traveldesk.backend.dto.support.SupportTicketMessageResponse;
import com.traveldesk.backend.dto.support.SupportTicketResponse;
import com.traveldesk.backend.entity.SupportTicket;
import com.traveldesk.backend.entity.SupportTicketMessage;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.enums.SupportTicketPriority;
import com.traveldesk.backend.enums.SupportTicketStatus;
import com.traveldesk.backend.repository.SupportTicketMessageRepository;
import com.traveldesk.backend.repository.SupportTicketRepository;
import com.traveldesk.backend.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class SupportTicketService {

    private static final int MAX_REFERENCE_ATTEMPTS = 5;
    private static final int MAX_PAGE_SIZE = 100;

    private final SupportTicketRepository supportTicketRepository;
    private final SupportTicketMessageRepository messageRepository;
    private final UserRepository userRepository;

    public SupportTicketService(
            SupportTicketRepository supportTicketRepository,
            SupportTicketMessageRepository messageRepository,
            UserRepository userRepository) {
        this.supportTicketRepository = supportTicketRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public SupportTicketResponse createTicket(
            String email,
            SupportTicketCreateRequest request) {
        User customer = findCustomer(email);
        SupportTicket ticket = new SupportTicket();
        ticket.setCustomer(customer);
        ticket.setTicketReference(generateTicketReference());
        ticket.setSubject(request.subject().trim());
        ticket.setDescription(request.description().trim());
        ticket.setCategory(normalizeCategory(request.category()));
        ticket.setPriority(request.priority());
        ticket.setStatus(SupportTicketStatus.OPEN);

        try {
            return toResponse(supportTicketRepository.saveAndFlush(ticket));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Could not allocate a unique support ticket reference",
                    exception
            );
        }
    }

    public Page<SupportTicketResponse> listCustomerTickets(
            String email,
            SupportTicketStatus status,
            SupportTicketPriority priority,
            String category,
            int page,
            int size) {
        User customer = findCustomer(email);
        return searchTickets(customer.getId(), status, priority, category, page, size);
    }

    public Page<SupportTicketResponse> listManagedTickets(
            SupportTicketStatus status,
            SupportTicketPriority priority,
            String category,
            int page,
            int size) {
        return searchTickets(null, status, priority, category, page, size);
    }

    public SupportTicketDetailsResponse getTicket(
            Long ticketId,
            String email,
            boolean ticketManager) {
        SupportTicket ticket = findAccessibleTicket(ticketId, email, ticketManager);
        List<SupportTicketMessageResponse> messages = messageRepository
                .findByTicket_IdOrderByCreatedAtAscIdAsc(ticketId)
                .stream()
                .map(this::toMessageResponse)
                .toList();
        return new SupportTicketDetailsResponse(toResponse(ticket), messages);
    }

    @Transactional
    public SupportTicketMessageResponse addMessage(
            Long ticketId,
            String email,
            boolean ticketManager,
            SupportTicketMessageRequest request) {
        User author = ticketManager ? findSupportStaff(email) : findCustomer(email);
        SupportTicket ticket = ticketManager
                ? supportTicketRepository.findWithCustomerByIdForUpdate(ticketId)
                        .orElseThrow(() -> ticketNotFound(ticketId))
                : supportTicketRepository.findByIdAndCustomer_IdForUpdate(
                                ticketId,
                                author.getId()
                        )
                        .orElseThrow(() -> ticketNotFound(ticketId));
        if (ticket.getStatus() == SupportTicketStatus.CLOSED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Messages cannot be added to a closed support ticket"
            );
        }

        SupportTicketMessage message = new SupportTicketMessage();
        message.setTicket(ticket);
        message.setAuthor(author);
        message.setMessage(request.message().trim());
        ticket.setUpdatedAt(LocalDateTime.now());
        return toMessageResponse(messageRepository.save(message));
    }

    @Transactional
    public SupportTicketResponse updateStatus(
            Long ticketId,
            SupportTicketStatus requestedStatus) {
        SupportTicket ticket = supportTicketRepository
                .findWithCustomerByIdForUpdate(ticketId)
                .orElseThrow(() -> ticketNotFound(ticketId));
        if (ticket.getStatus() == requestedStatus) {
            return toResponse(ticket);
        }
        if (!isAllowedTransition(ticket.getStatus(), requestedStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Support ticket status cannot be changed from "
                            + ticket.getStatus() + " to " + requestedStatus
            );
        }

        ticket.setStatus(requestedStatus);
        return toResponse(supportTicketRepository.saveAndFlush(ticket));
    }

    private Page<SupportTicketResponse> searchTickets(
            Long customerId,
            SupportTicketStatus status,
            SupportTicketPriority priority,
            String category,
            int page,
            int size) {
        Pageable pageable = createPageable(page, size);
        String normalizedCategory = category == null || category.isBlank()
                ? null
                : normalizeCategory(category);
        return supportTicketRepository.searchTickets(
                        customerId,
                        status,
                        priority,
                        normalizedCategory,
                        pageable
                )
                .map(this::toResponse);
    }

    private Pageable createPageable(int page, int size) {
        if (page < 0 || size < 1 || size > MAX_PAGE_SIZE) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Page must be non-negative and size must be between 1 and "
                            + MAX_PAGE_SIZE
            );
        }
        return PageRequest.of(
                page,
                size,
                Sort.by(Sort.Direction.DESC, "createdAt")
                        .and(Sort.by(Sort.Direction.DESC, "id"))
        );
    }

    private SupportTicket findAccessibleTicket(
            Long ticketId,
            String email,
            boolean ticketManager) {
        if (ticketManager) {
            findSupportStaff(email);
            return supportTicketRepository.findWithCustomerById(ticketId)
                    .orElseThrow(() -> ticketNotFound(ticketId));
        }

        User customer = findCustomer(email);
        return supportTicketRepository.findByIdAndCustomer_Id(ticketId, customer.getId())
                .orElseThrow(() -> ticketNotFound(ticketId));
    }

    private User findCustomer(String email) {
        User customer = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer profile not found"
                ));
        if (customer.getRole().getName() != RoleName.CUSTOMER
                || !Boolean.TRUE.equals(customer.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "An active customer account is required"
            );
        }
        return customer;
    }

    private User findSupportStaff(String email) {
        User staff = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Support staff profile not found"
                ));
        RoleName roleName = staff.getRole().getName();
        if ((roleName != RoleName.ADMIN && roleName != RoleName.SUPPORT_STAFF)
                || !Boolean.TRUE.equals(staff.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "An active administrator or support staff account is required"
            );
        }
        return staff;
    }

    private String generateTicketReference() {
        for (int attempt = 0; attempt < MAX_REFERENCE_ATTEMPTS; attempt++) {
            String reference = "TD-SUP-" + UUID.randomUUID()
                    .toString()
                    .replace("-", "")
                    .toUpperCase(Locale.ROOT);
            if (!supportTicketRepository.existsByTicketReference(reference)) {
                return reference;
            }
        }
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Could not allocate a unique support ticket reference"
        );
    }

    private String normalizeCategory(String category) {
        String normalized = category.trim().toUpperCase(Locale.ROOT);
        if (normalized.isEmpty() || normalized.length() > 50) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Support ticket category must contain 1 to 50 characters"
            );
        }
        return normalized;
    }

    private boolean isAllowedTransition(
            SupportTicketStatus current,
            SupportTicketStatus requested) {
        return switch (current) {
            case OPEN -> requested == SupportTicketStatus.IN_PROGRESS
                    || requested == SupportTicketStatus.RESOLVED
                    || requested == SupportTicketStatus.CLOSED;
            case IN_PROGRESS -> requested == SupportTicketStatus.OPEN
                    || requested == SupportTicketStatus.RESOLVED
                    || requested == SupportTicketStatus.CLOSED;
            case RESOLVED -> requested == SupportTicketStatus.IN_PROGRESS
                    || requested == SupportTicketStatus.CLOSED;
            case CLOSED -> false;
        };
    }

    private SupportTicketResponse toResponse(SupportTicket ticket) {
        User customer = ticket.getCustomer();
        String customerName = customer.getLastName() == null
                || customer.getLastName().isBlank()
                ? customer.getFirstName()
                : customer.getFirstName() + " " + customer.getLastName();
        return new SupportTicketResponse(
                ticket.getId(),
                ticket.getTicketReference(),
                customer.getId(),
                customerName,
                ticket.getSubject(),
                ticket.getDescription(),
                ticket.getCategory(),
                ticket.getPriority(),
                ticket.getStatus(),
                ticket.getCreatedAt(),
                ticket.getUpdatedAt()
        );
    }

    private SupportTicketMessageResponse toMessageResponse(
            SupportTicketMessage message) {
        User author = message.getAuthor();
        String authorName = author.getLastName() == null
                || author.getLastName().isBlank()
                ? author.getFirstName()
                : author.getFirstName() + " " + author.getLastName();
        return new SupportTicketMessageResponse(
                message.getId(),
                author.getId(),
                authorName,
                author.getRole().getName(),
                message.getMessage(),
                message.getCreatedAt()
        );
    }

    private ResponseStatusException ticketNotFound(Long ticketId) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Support ticket not found: " + ticketId
        );
    }
}
