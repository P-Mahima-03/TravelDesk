package com.traveldesk.backend.dto.support;

import com.traveldesk.backend.enums.SupportTicketPriority;
import com.traveldesk.backend.enums.SupportTicketStatus;

import java.time.LocalDateTime;

public record SupportTicketResponse(
        Long id,
        String ticketReference,
        Long customerId,
        String customerName,
        String subject,
        String description,
        String category,
        SupportTicketPriority priority,
        SupportTicketStatus status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
