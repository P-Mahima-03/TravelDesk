package com.traveldesk.backend.dto.traveller;

import com.traveldesk.backend.enums.TravellerGender;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record TravellerRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 201, message = "Full name must be at most 201 characters")
        String fullName,

        @NotNull(message = "Date of birth is required")
        @PastOrPresent(message = "Date of birth cannot be in the future")
        LocalDate dateOfBirth,

        @NotNull(message = "Gender is required")
        TravellerGender gender,

        @Size(max = 50, message = "Passport number must be at most 50 characters")
        String passportNumber
) {
}
