package com.traveldesk.backend.dto.payment;

import com.traveldesk.backend.enums.PaymentMethod;
import jakarta.validation.constraints.NotNull;

public record PaymentCreateRequest(
        @NotNull(message = "Payment method is required")
        PaymentMethod paymentMethod
) {
}
