package com.traveldesk.backend.repository;

import com.traveldesk.backend.entity.SupportTicket;
import com.traveldesk.backend.enums.SupportTicketPriority;
import com.traveldesk.backend.enums.SupportTicketStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {

    boolean existsByTicketReference(String ticketReference);

    @EntityGraph(attributePaths = {"customer", "customer.role"})
    Optional<SupportTicket> findWithCustomerById(Long id);

    @EntityGraph(attributePaths = {"customer", "customer.role"})
    Optional<SupportTicket> findByIdAndCustomer_Id(Long id, Long customerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"customer", "customer.role"})
    @Query("select ticket from SupportTicket ticket where ticket.id = :id")
    Optional<SupportTicket> findWithCustomerByIdForUpdate(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"customer", "customer.role"})
    @Query("""
            select ticket
            from SupportTicket ticket
            where ticket.id = :id and ticket.customer.id = :customerId
            """)
    Optional<SupportTicket> findByIdAndCustomer_IdForUpdate(
            @Param("id") Long id,
            @Param("customerId") Long customerId
    );

    @EntityGraph(attributePaths = {"customer", "customer.role"})
    @Query("""
            select ticket
            from SupportTicket ticket
            where (:customerId is null or ticket.customer.id = :customerId)
              and (:status is null or ticket.status = :status)
              and (:priority is null or ticket.priority = :priority)
              and (:category is null or ticket.category = :category)
            """)
    Page<SupportTicket> searchTickets(
            @Param("customerId") Long customerId,
            @Param("status") SupportTicketStatus status,
            @Param("priority") SupportTicketPriority priority,
            @Param("category") String category,
            Pageable pageable
    );
}
