package com.traveldesk.backend.dto.payment;

import com.traveldesk.backend.enums.PaymentStatus;
import jakarta.validation.constraints.NotNull;

public record PaymentStatusRequest(
        @NotNull(message = "Payment status is required")
        PaymentStatus status
) {
}
