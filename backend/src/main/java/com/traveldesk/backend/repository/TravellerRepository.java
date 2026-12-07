
package com.traveldesk.backend.repository;

import com.traveldesk.backend.entity.Traveller;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TravellerRepository extends JpaRepository<Traveller, Long> {
    List<Traveller> findByBooking_Id(Long bookingId);
    long countByBooking_Id(Long bookingId);
    Optional<Traveller> findByIdAndBooking_Id(Long id, Long bookingId);
    List<Traveller> findByPassportNumber(String passportNumber);
}
