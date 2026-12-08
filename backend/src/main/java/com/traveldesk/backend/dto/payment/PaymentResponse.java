package com.traveldesk.backend.dto.payment;

import com.traveldesk.backend.enums.PaymentMethod;
import com.traveldesk.backend.enums.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(
        Long id,
        Long bookingId,
        String bookingReference,
        BigDecimal amount,
        String currency,
        PaymentMethod paymentMethod,
        String transactionReference,
        PaymentStatus paymentStatus,
        LocalDateTime paidAt,
        LocalDateTime createdAt
) {
}
