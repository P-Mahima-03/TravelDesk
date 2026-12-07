package com.traveldesk.backend.dto.support;

import com.traveldesk.backend.enums.SupportTicketPriority;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SupportTicketCreateRequest(
        @NotBlank
        @Size(max = 150)
        String subject,
        @NotBlank
        @Size(max = 5000)
        String description,
        @NotBlank
        @Size(max = 50)
        String category,
        @NotNull
        SupportTicketPriority priority
) {
}
