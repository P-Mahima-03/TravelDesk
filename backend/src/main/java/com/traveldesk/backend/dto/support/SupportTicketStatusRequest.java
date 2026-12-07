package com.traveldesk.backend.dto.support;

import com.traveldesk.backend.enums.SupportTicketStatus;
import jakarta.validation.constraints.NotNull;

public record SupportTicketStatusRequest(
        @NotNull
        SupportTicketStatus status
) {
}
