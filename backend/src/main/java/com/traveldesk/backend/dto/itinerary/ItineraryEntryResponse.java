package com.traveldesk.backend.dto.itinerary;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record ItineraryEntryResponse(
        Long id,
        Long bookingId,
        Integer dayNumber,
        String activityTitle,
        String description,
        String location,
        LocalDate scheduledDate,
        LocalTime startTime,
        LocalTime endTime,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
}
