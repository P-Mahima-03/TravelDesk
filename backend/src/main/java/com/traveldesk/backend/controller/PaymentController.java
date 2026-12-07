package com.traveldesk.backend.controller;

import com.traveldesk.backend.dto.payment.PaymentCreateRequest;
import com.traveldesk.backend.dto.payment.PaymentResponse;
import com.traveldesk.backend.dto.payment.PaymentStatusRequest;
import com.traveldesk.backend.service.PaymentService;
import jakarta.validation.Valid;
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
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/bookings/{bookingId}/payments")
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<List<PaymentResponse>> listBookingPayments(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal UserDetails currentUser) {
        return ResponseEntity.ok(paymentService.listBookingPayments(
                bookingId,
                currentUser.getUsername(),
                isPaymentManager(currentUser)
        ));
    }

    @PostMapping("/bookings/{bookingId}/payments")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<PaymentResponse> createPayment(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal UserDetails currentUser,
            @Valid @RequestBody PaymentCreateRequest request) {
        PaymentResponse response = paymentService.createPayment(
                bookingId,
                currentUser.getUsername(),
                request
        );
        return ResponseEntity
                .created(URI.create(
                        "/api/bookings/" + bookingId + "/payments/" + response.id()
                ))
                .body(response);
    }

    @GetMapping("/payments")
    @PreAuthorize("hasAnyRole('ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<List<PaymentResponse>> listAllPayments() {
        return ResponseEntity.ok(paymentService.listAllPayments());
    }

    @PatchMapping("/payments/{paymentId}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'TRAVEL_AGENT')")
    public ResponseEntity<PaymentResponse> updatePaymentStatus(
            @PathVariable Long paymentId,
            @Valid @RequestBody PaymentStatusRequest request) {
        return ResponseEntity.ok(
                paymentService.updatePaymentStatus(paymentId, request.status())
        );
    }

    private boolean isPaymentManager(UserDetails user) {
        return user.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_ADMIN"))
                || user.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_TRAVEL_AGENT"));
    }
}
