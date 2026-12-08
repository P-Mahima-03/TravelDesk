package com.traveldesk.backend.repository;

import com.traveldesk.backend.entity.SupportTicketMessage;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupportTicketMessageRepository
        extends JpaRepository<SupportTicketMessage, Long> {

    @EntityGraph(attributePaths = {"author", "author.role"})
    List<SupportTicketMessage> findByTicket_IdOrderByCreatedAtAscIdAsc(Long ticketId);
}
