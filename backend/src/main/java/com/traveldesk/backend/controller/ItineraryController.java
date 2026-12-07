package com.traveldesk.backend.controller;

import com.traveldesk.backend.dto.itinerary.ItineraryEntryRequest;
import com.traveldesk.backend.dto.itinerary.ItineraryEntryResponse;
import com.traveldesk.backend.service.ItineraryService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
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
@RequestMapping("/api/bookings/{bookingId}/itinerary")
@PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN', 'TRAVEL_AGENT')")
public class ItineraryController {

    private final ItineraryService itineraryService;

    public ItineraryController(ItineraryService itineraryService) {
        this.itineraryService = itineraryService;
    }

    @GetMapping
    public ResponseEntity<List<ItineraryEntryResponse>> listEntries(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal UserDetails currentUser) {
        return ResponseEntity.ok(itineraryService.listEntries(
                bookingId,
                currentUser.getUsername(),
                isBookingManager(currentUser)
        ));
    }

    @PostMapping
    public ResponseEntity<ItineraryEntryResponse> createEntry(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal UserDetails currentUser,
            @Valid @RequestBody ItineraryEntryRequest request) {
        ItineraryEntryResponse response = itineraryService.createEntry(
                bookingId,
                currentUser.getUsername(),
                isBookingManager(currentUser),
                request
        );
        return ResponseEntity
                .created(URI.create(
                        "/api/bookings/" + bookingId + "/itinerary/" + response.id()
                ))
                .body(response);
    }

    @PutMapping("/{entryId}")
    public ResponseEntity<ItineraryEntryResponse> updateEntry(
            @PathVariable Long bookingId,
            @PathVariable Long entryId,
            @AuthenticationPrincipal UserDetails currentUser,
            @Valid @RequestBody ItineraryEntryRequest request) {
        return ResponseEntity.ok(itineraryService.updateEntry(
                bookingId,
                entryId,
                currentUser.getUsername(),
                isBookingManager(currentUser),
                request
        ));
    }

    @DeleteMapping("/{entryId}")
    public ResponseEntity<Void> deleteEntry(
            @PathVariable Long bookingId,
            @PathVariable Long entryId,
            @AuthenticationPrincipal UserDetails currentUser) {
        itineraryService.deleteEntry(
                bookingId,
                entryId,
                currentUser.getUsername(),
                isBookingManager(currentUser)
        );
        return ResponseEntity.noContent().build();
    }

    private boolean isBookingManager(UserDetails user) {
        return user.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_ADMIN"))
                || user.getAuthorities().contains(
                new SimpleGrantedAuthority("ROLE_TRAVEL_AGENT"));
    }
}
