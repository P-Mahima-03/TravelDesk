package com.traveldesk.backend.dto.support;

import org.springframework.data.domain.Page;

import java.util.List;

public record SupportTicketPageResponse(
        List<SupportTicketResponse> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean first,
        boolean last
) {
    public static SupportTicketPageResponse from(Page<SupportTicketResponse> result) {
        return new SupportTicketPageResponse(
                result.getContent(),
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                result.isFirst(),
                result.isLast()
        );
    }
}
