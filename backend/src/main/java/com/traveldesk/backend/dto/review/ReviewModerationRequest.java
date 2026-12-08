package com.traveldesk.backend.dto.review;

import com.traveldesk.backend.enums.ReviewStatus;
import jakarta.validation.constraints.NotNull;

public record ReviewModerationRequest(
        @NotNull(message = "Review status is required")
        ReviewStatus status
) {
}
