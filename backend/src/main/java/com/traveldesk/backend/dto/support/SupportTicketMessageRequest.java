package com.traveldesk.backend.dto.support;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SupportTicketMessageRequest(
        @NotBlank
        @Size(max = 4000)
        String message
) {
}
