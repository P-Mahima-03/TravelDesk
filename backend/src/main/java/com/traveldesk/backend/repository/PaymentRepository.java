
package com.traveldesk.backend.repository;

import com.traveldesk.backend.entity.Payment;
import com.traveldesk.backend.enums.PaymentStatus;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    @EntityGraph(attributePaths = "booking")
    List<Payment> findByBooking_IdOrderByCreatedAtDescIdDesc(Long bookingId);

    @EntityGraph(attributePaths = "booking")
    List<Payment> findAllByOrderByCreatedAtDescIdDesc();

    @EntityGraph(attributePaths = "booking")
    Optional<Payment> findWithBookingById(Long id);

    Optional<Payment> findByTransactionReference(String reference);

    boolean existsByTransactionReference(String reference);

    List<Payment> findByPaymentStatus(PaymentStatus status);
}
