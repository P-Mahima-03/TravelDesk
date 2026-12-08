package com.traveldesk.backend.repository;

import com.traveldesk.backend.entity.ItineraryEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ItineraryEntryRepository extends JpaRepository<ItineraryEntry, Long> {
    List<ItineraryEntry> findByBooking_IdOrderByDayNumberAscStartTimeAscIdAsc(
            Long bookingId);

    Optional<ItineraryEntry> findByIdAndBooking_Id(Long id, Long bookingId);
}
