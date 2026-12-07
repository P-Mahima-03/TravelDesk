package com.traveldesk.backend.dto.itinerary;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;

public record ItineraryEntryRequest(
        @NotNull(message = "Day number is required")
        @Positive(message = "Day number must be positive")
        Integer dayNumber,

        @NotBlank(message = "Activity title is required")
        @Size(max = 200, message = "Activity title must be at most 200 characters")
        String activityTitle,

        @Size(max = 5000, message = "Description must be at most 5000 characters")
        String description,

        @Size(max = 200, message = "Location must be at most 200 characters")
        String location,

        @NotNull(message = "Scheduled date is required")
        LocalDate scheduledDate,

        LocalTime startTime,

        LocalTime endTime
) {
}
