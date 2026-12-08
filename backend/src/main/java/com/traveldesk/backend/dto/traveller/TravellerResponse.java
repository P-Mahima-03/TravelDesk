package com.traveldesk.backend.dto.traveller;

import com.traveldesk.backend.enums.TravellerGender;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record TravellerResponse(
        Long id,
        Long bookingId,
        String fullName,
        LocalDate dateOfBirth,
        TravellerGender gender,
        String passportNumber,
        LocalDateTime createdAt
) {
}
