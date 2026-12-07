package com.traveldesk.backend.dto.support;

import com.traveldesk.backend.enums.RoleName;

import java.time.LocalDateTime;

public record SupportTicketMessageResponse(
        Long id,
        Long authorId,
        String authorName,
        RoleName authorRole,
        String message,
        LocalDateTime createdAt
) {
}
