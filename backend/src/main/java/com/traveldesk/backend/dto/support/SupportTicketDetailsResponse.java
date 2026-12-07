package com.traveldesk.backend.dto.support;

import java.util.List;

public record SupportTicketDetailsResponse(
        SupportTicketResponse ticket,
        List<SupportTicketMessageResponse> messages
) {
}
