package com.traveldesk.backend.controller;

import com.traveldesk.backend.dto.traveller.TravellerRequest;
import com.traveldesk.backend.dto.traveller.TravellerResponse;
import com.traveldesk.backend.service.TravellerService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/bookings/{bookingId}/travellers")
@PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN', 'TRAVEL_AGENT')")
public class TravellerController {

    private final TravellerService travellerService;

    public TravellerController(TravellerService travellerService) {
        this.travellerService = travellerService;
    }

    @GetMapping
    public ResponseEntity<List<TravellerResponse>> listTravellers(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal UserDetails currentUser) {
        return ResponseEntity.ok(travellerService.listTravellers(
                bookingId,
                currentUser.getUsername(),
                isBookingManager(currentUser)
        ));
    }

    @PostMapping
    public ResponseEntity<TravellerResponse> addTraveller(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal UserDetails currentUser,
            @Valid @RequestBody TravellerRequest request) {
        TravellerResponse response = travellerService.addTraveller(
                bookingId,
                currentUser.getUsername(),
                isBookingManager(currentUser),
                request
        );
        return ResponseEntity
                .created(URI.create(
                        "/api/bookings/" + bookingId + "/travellers/" + response.id()
                ))
                .body(response);
    }

    @PutMapping("/{travellerId}")
    public ResponseEntity<TravellerResponse> updateTraveller(
            @PathVariable Long bookingId,
            @PathVariable Long travellerId,
            @AuthenticationPrincipal UserDetails currentUser,
            @Valid @RequestBody TravellerRequest request) {
        return ResponseEntity.ok(travellerService.updateTraveller(
                bookingId,
                travellerId,
                currentUser.getUsername(),
                isBookingManager(currentUser),
                request
        ));
    }

    private boolean isBookingManager(UserDetails user) {
        return user.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_ADMIN"))
                || user.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_TRAVEL_AGENT"));
    }
}
