package com.traveldesk.backend.dto.review;

import java.time.LocalDateTime;

public record PublicReviewResponse(
        Long id,
        Long packageId,
        String packageTitle,
        String destinationName,
        Integer rating,
        String title,
        String comment,
        LocalDateTime createdAt
) {
}
