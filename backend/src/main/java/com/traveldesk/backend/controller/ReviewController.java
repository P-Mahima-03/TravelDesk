package com.traveldesk.backend.controller;

import com.traveldesk.backend.dto.review.PublicReviewResponse;
import com.traveldesk.backend.dto.review.ReviewModerationRequest;
import com.traveldesk.backend.dto.review.ReviewRequest;
import com.traveldesk.backend.dto.review.ReviewResponse;
import com.traveldesk.backend.service.ReviewService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @PostMapping("/bookings/{bookingId}/reviews")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ReviewResponse> createReview(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal UserDetails currentUser,
            @Valid @RequestBody ReviewRequest request) {
        ReviewResponse response = reviewService.createReview(
                bookingId,
                currentUser.getUsername(),
                request
        );
        return ResponseEntity
                .created(URI.create("/api/reviews/" + response.id()))
                .body(response);
    }

    @GetMapping("/reviews/my")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<ReviewResponse>> listCustomerReviews(
            @AuthenticationPrincipal UserDetails currentUser) {
        return ResponseEntity.ok(
                reviewService.listCustomerReviews(currentUser.getUsername())
        );
    }

    @PutMapping("/reviews/{reviewId}")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<ReviewResponse> updateCustomerReview(
            @PathVariable Long reviewId,
            @AuthenticationPrincipal UserDetails currentUser,
            @Valid @RequestBody ReviewRequest request) {
        return ResponseEntity.ok(reviewService.updateCustomerReview(
                reviewId,
                currentUser.getUsername(),
                request
        ));
    }

    @GetMapping("/reviews")
    public ResponseEntity<List<PublicReviewResponse>> listApprovedReviews(
            @RequestParam(required = false) Long packageId,
            @RequestParam(required = false) Integer rating) {
        return ResponseEntity.ok(
                reviewService.listApprovedReviews(packageId, rating)
        );
    }

    @GetMapping("/reviews/{reviewId}")
    public ResponseEntity<PublicReviewResponse> getApprovedReview(
            @PathVariable Long reviewId) {
        return ResponseEntity.ok(reviewService.getApprovedReview(reviewId));
    }

    @GetMapping("/reviews/management")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<ReviewResponse>> listAllReviews() {
        return ResponseEntity.ok(reviewService.listAllReviews());
    }

    @PatchMapping("/reviews/{reviewId}/moderation")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ReviewResponse> moderateReview(
            @PathVariable Long reviewId,
            @Valid @RequestBody ReviewModerationRequest request) {
        return ResponseEntity.ok(
                reviewService.moderateReview(reviewId, request.status())
        );
    }

    @DeleteMapping("/reviews/{reviewId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteReview(@PathVariable Long reviewId) {
        reviewService.deleteReview(reviewId);
        return ResponseEntity.noContent().build();
    }
}
