package com.traveldesk.backend.dto.review;

import com.traveldesk.backend.enums.ReviewStatus;

import java.time.LocalDateTime;

public record ReviewResponse(
        Long id,
        Long bookingId,
        Long customerId,
        Long packageId,
        String packageTitle,
        Integer rating,
        String title,
        String comment,
        ReviewStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
