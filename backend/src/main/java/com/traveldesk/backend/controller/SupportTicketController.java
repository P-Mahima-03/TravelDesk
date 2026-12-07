package com.traveldesk.backend.controller;

import com.traveldesk.backend.dto.support.SupportTicketCreateRequest;
import com.traveldesk.backend.dto.support.SupportTicketDetailsResponse;
import com.traveldesk.backend.dto.support.SupportTicketMessageRequest;
import com.traveldesk.backend.dto.support.SupportTicketMessageResponse;
import com.traveldesk.backend.dto.support.SupportTicketPageResponse;
import com.traveldesk.backend.dto.support.SupportTicketResponse;
import com.traveldesk.backend.dto.support.SupportTicketStatusRequest;
import com.traveldesk.backend.enums.SupportTicketPriority;
import com.traveldesk.backend.enums.SupportTicketStatus;
import com.traveldesk.backend.service.SupportTicketService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.net.URI;
import java.util.Locale;

@RestController
@RequestMapping("/api/support/tickets")
public class SupportTicketController {

    private final SupportTicketService supportTicketService;

    public SupportTicketController(SupportTicketService supportTicketService) {
        this.supportTicketService = supportTicketService;
    }

    @PostMapping
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<SupportTicketResponse> createTicket(
            @AuthenticationPrincipal UserDetails currentUser,
            @Valid @RequestBody SupportTicketCreateRequest request) {
        SupportTicketResponse response = supportTicketService.createTicket(
                currentUser.getUsername(),
                request
        );
        return ResponseEntity
                .created(URI.create("/api/support/tickets/" + response.id()))
                .body(response);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<SupportTicketPageResponse> listMyTickets(
            @AuthenticationPrincipal UserDetails currentUser,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(SupportTicketPageResponse.from(
                supportTicketService.listCustomerTickets(
                        currentUser.getUsername(),
                        parseStatus(status),
                        parsePriority(priority),
                        category,
                        page,
                        size
                )
        ));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_STAFF')")
    public ResponseEntity<SupportTicketPageResponse> listAllTickets(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(SupportTicketPageResponse.from(
                supportTicketService.listManagedTickets(
                        parseStatus(status),
                        parsePriority(priority),
                        category,
                        page,
                        size
                )
        ));
    }

    @GetMapping("/{ticketId}")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN', 'SUPPORT_STAFF')")
    public ResponseEntity<SupportTicketDetailsResponse> getTicket(
            @PathVariable Long ticketId,
            @AuthenticationPrincipal UserDetails currentUser) {
        return ResponseEntity.ok(supportTicketService.getTicket(
                ticketId,
                currentUser.getUsername(),
                isTicketManager(currentUser)
        ));
    }

    @PostMapping("/{ticketId}/messages")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN', 'SUPPORT_STAFF')")
    public ResponseEntity<SupportTicketMessageResponse> addMessage(
            @PathVariable Long ticketId,
            @AuthenticationPrincipal UserDetails currentUser,
            @Valid @RequestBody SupportTicketMessageRequest request) {
        SupportTicketMessageResponse response = supportTicketService.addMessage(
                ticketId,
                currentUser.getUsername(),
                isTicketManager(currentUser),
                request
        );
        return ResponseEntity
                .created(URI.create(
                        "/api/support/tickets/" + ticketId
                                + "/messages/" + response.id()
                ))
                .body(response);
    }

    @PatchMapping("/{ticketId}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPPORT_STAFF')")
    public ResponseEntity<SupportTicketResponse> updateStatus(
            @PathVariable Long ticketId,
            @Valid @RequestBody SupportTicketStatusRequest request) {
        return ResponseEntity.ok(supportTicketService.updateStatus(
                ticketId,
                request.status()
        ));
    }

    private boolean isTicketManager(UserDetails user) {
        return user.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_ADMIN"))
                || user.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_SUPPORT_STAFF"));
    }

    private SupportTicketStatus parseStatus(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return SupportTicketStatus.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid support ticket status"
            );
        }
    }

    private SupportTicketPriority parsePriority(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return SupportTicketPriority.valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid support ticket priority"
            );
        }
    }
}
