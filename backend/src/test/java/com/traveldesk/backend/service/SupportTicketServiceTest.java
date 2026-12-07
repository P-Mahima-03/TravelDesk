package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.support.SupportTicketCreateRequest;
import com.traveldesk.backend.dto.support.SupportTicketMessageRequest;
import com.traveldesk.backend.dto.support.SupportTicketResponse;
import com.traveldesk.backend.entity.Role;
import com.traveldesk.backend.entity.SupportTicket;
import com.traveldesk.backend.entity.SupportTicketMessage;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.enums.SupportTicketPriority;
import com.traveldesk.backend.enums.SupportTicketStatus;
import com.traveldesk.backend.repository.SupportTicketMessageRepository;
import com.traveldesk.backend.repository.SupportTicketRepository;
import com.traveldesk.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SupportTicketServiceTest {

    @Mock
    private SupportTicketRepository supportTicketRepository;

    @Mock
    private SupportTicketMessageRepository messageRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private SupportTicketService supportTicketService;

    private User customer;
    private User supportStaff;
    private SupportTicket ticket;

    @BeforeEach
    void setUp() {
        customer = user(11L, "customer@example.com", RoleName.CUSTOMER);
        supportStaff = user(12L, "support@example.com", RoleName.SUPPORT_STAFF);
        ticket = new SupportTicket();
        ticket.setId(41L);
        ticket.setTicketReference("TD-SUP-REFERENCE");
        ticket.setCustomer(customer);
        ticket.setSubject("Booking help");
        ticket.setDescription("Need help with my booking.");
        ticket.setCategory("BOOKING");
        ticket.setPriority(SupportTicketPriority.HIGH);
        ticket.setStatus(SupportTicketStatus.OPEN);
    }

    @Test
    void createsTicketForActiveCustomerWithUniqueReferenceAndOpenStatus() {
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(supportTicketRepository.existsByTicketReference(anyString()))
                .thenReturn(false);
        when(supportTicketRepository.saveAndFlush(any(SupportTicket.class)))
                .thenAnswer(invocation -> {
                    SupportTicket saved = invocation.getArgument(0);
                    saved.setId(41L);
                    return saved;
                });

        SupportTicketResponse response = supportTicketService.createTicket(
                customer.getEmail(),
                new SupportTicketCreateRequest(
                        "  Booking help  ",
                        "  Need help with my booking.  ",
                        "  booking ",
                        SupportTicketPriority.HIGH
                )
        );

        ArgumentCaptor<SupportTicket> ticketCaptor =
                ArgumentCaptor.forClass(SupportTicket.class);
        verify(supportTicketRepository).saveAndFlush(ticketCaptor.capture());
        SupportTicket saved = ticketCaptor.getValue();
        assertEquals(customer, saved.getCustomer());
        assertEquals("Booking help", saved.getSubject());
        assertEquals("Need help with my booking.", saved.getDescription());
        assertEquals("BOOKING", saved.getCategory());
        assertEquals(SupportTicketStatus.OPEN, saved.getStatus());
        assertTrue(response.ticketReference().startsWith("TD-SUP-"));
        assertEquals(SupportTicketPriority.HIGH, response.priority());
    }

    @Test
    void customerListingIsScopedAndUsesRequestedFiltersAndPage() {
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(supportTicketRepository.searchTickets(
                eq(customer.getId()),
                eq(SupportTicketStatus.OPEN),
                eq(SupportTicketPriority.HIGH),
                eq("BOOKING"),
                any(Pageable.class)
        )).thenAnswer(invocation -> new PageImpl<>(
                List.of(ticket),
                invocation.getArgument(4),
                6
        ));

        Page<SupportTicketResponse> results = supportTicketService.listCustomerTickets(
                customer.getEmail(),
                SupportTicketStatus.OPEN,
                SupportTicketPriority.HIGH,
                "booking",
                1,
                5
        );

        assertEquals(6, results.getTotalElements());
        assertEquals(1, results.getNumber());
        assertEquals("TD-SUP-REFERENCE", results.getContent().get(0).ticketReference());
        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(supportTicketRepository).searchTickets(
                eq(customer.getId()),
                eq(SupportTicketStatus.OPEN),
                eq(SupportTicketPriority.HIGH),
                eq("BOOKING"),
                pageableCaptor.capture()
        );
        assertEquals(1, pageableCaptor.getValue().getPageNumber());
        assertEquals(5, pageableCaptor.getValue().getPageSize());
    }

    @Test
    void rejectsAnotherCustomersTicketAsNotFound() {
        User otherCustomer = user(13L, "other@example.com", RoleName.CUSTOMER);
        when(userRepository.findByEmail(otherCustomer.getEmail()))
                .thenReturn(Optional.of(otherCustomer));
        when(supportTicketRepository.findByIdAndCustomer_Id(41L, 13L))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> supportTicketService.getTicket(41L, otherCustomer.getEmail(), false)
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(messageRepository, never())
                .findByTicket_IdOrderByCreatedAtAscIdAsc(41L);
    }

    @Test
    void savesRepliesForTheOwnerAndForSupportStaff() {
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(userRepository.findByEmail(supportStaff.getEmail()))
                .thenReturn(Optional.of(supportStaff));
        when(supportTicketRepository.findByIdAndCustomer_IdForUpdate(
                41L,
                customer.getId()
        ))
                .thenReturn(Optional.of(ticket));
        when(supportTicketRepository.findWithCustomerByIdForUpdate(41L))
                .thenReturn(Optional.of(ticket));
        when(messageRepository.save(any(SupportTicketMessage.class)))
                .thenAnswer(invocation -> {
                    SupportTicketMessage message = invocation.getArgument(0);
                    message.setId(90L);
                    return message;
                });

        var customerReply = supportTicketService.addMessage(
                41L,
                customer.getEmail(),
                false,
                new SupportTicketMessageRequest("  I can provide more details.  ")
        );
        var staffReply = supportTicketService.addMessage(
                41L,
                supportStaff.getEmail(),
                true,
                new SupportTicketMessageRequest("We are looking into this.")
        );

        assertEquals(90L, customerReply.id());
        assertEquals("I can provide more details.", customerReply.message());
        assertEquals(RoleName.CUSTOMER, customerReply.authorRole());
        assertEquals("We are looking into this.", staffReply.message());
        assertEquals(RoleName.SUPPORT_STAFF, staffReply.authorRole());
        verify(messageRepository, org.mockito.Mockito.times(2))
                .save(any(SupportTicketMessage.class));
    }

    @Test
    void blocksRepliesToClosedTickets() {
        ticket.setStatus(SupportTicketStatus.CLOSED);
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(supportTicketRepository.findByIdAndCustomer_IdForUpdate(
                41L,
                customer.getId()
        ))
                .thenReturn(Optional.of(ticket));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> supportTicketService.addMessage(
                        41L,
                        customer.getEmail(),
                        false,
                        new SupportTicketMessageRequest("Reply")
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(messageRepository, never()).save(any(SupportTicketMessage.class));
    }

    @Test
    void enforcesSupportTicketStatusTransitions() {
        when(supportTicketRepository.findWithCustomerByIdForUpdate(41L))
                .thenReturn(Optional.of(ticket));
        when(supportTicketRepository.saveAndFlush(any(SupportTicket.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        assertEquals(
                SupportTicketStatus.IN_PROGRESS,
                supportTicketService.updateStatus(41L, SupportTicketStatus.IN_PROGRESS).status()
        );
        assertEquals(
                SupportTicketStatus.RESOLVED,
                supportTicketService.updateStatus(41L, SupportTicketStatus.RESOLVED).status()
        );
        assertEquals(
                SupportTicketStatus.CLOSED,
                supportTicketService.updateStatus(41L, SupportTicketStatus.CLOSED).status()
        );
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> supportTicketService.updateStatus(41L, SupportTicketStatus.OPEN)
        );
        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
    }

    @Test
    void rejectsInvalidPaginationAndInactiveOrNonCustomerAccounts() {
        ResponseStatusException pageException = assertThrows(
                ResponseStatusException.class,
                () -> supportTicketService.listManagedTickets(null, null, null, 0, 101)
        );
        assertEquals(HttpStatus.BAD_REQUEST, pageException.getStatusCode());

        User disabledCustomer = user(15L, "disabled@example.com", RoleName.CUSTOMER);
        disabledCustomer.setIsActive(false);
        when(userRepository.findByEmail(disabledCustomer.getEmail()))
                .thenReturn(Optional.of(disabledCustomer));

        ResponseStatusException customerException = assertThrows(
                ResponseStatusException.class,
                () -> supportTicketService.listCustomerTickets(
                        disabledCustomer.getEmail(),
                        null,
                        null,
                        null,
                        0,
                        20
                )
        );
        assertEquals(HttpStatus.FORBIDDEN, customerException.getStatusCode());
    }

    private User user(Long id, String email, RoleName roleName) {
        Role role = new Role();
        role.setName(roleName);
        User user = new User();
        user.setId(id);
        user.setEmail(email);
        user.setFirstName(roleName.name());
        user.setLastName("Tester");
        user.setRole(role);
        user.setIsActive(true);
        return user;
    }
}
