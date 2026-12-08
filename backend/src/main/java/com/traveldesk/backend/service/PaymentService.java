package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.payment.PaymentCreateRequest;
import com.traveldesk.backend.dto.payment.PaymentResponse;
import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Payment;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.BookingStatus;
import com.traveldesk.backend.enums.PaymentStatus;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.PaymentRepository;
import com.traveldesk.backend.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
public class PaymentService {

    private static final String PAYMENT_CURRENCY = "USD";
    private static final int MAX_REFERENCE_ATTEMPTS = 5;

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;

    public PaymentService(
            BookingRepository bookingRepository,
            PaymentRepository paymentRepository,
            UserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
    }

    public List<PaymentResponse> listBookingPayments(
            Long bookingId,
            String email,
            boolean paymentManager) {
        findAccessibleBooking(bookingId, email, paymentManager);
        return paymentRepository.findByBooking_IdOrderByCreatedAtDescIdDesc(bookingId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public List<PaymentResponse> listAllPayments() {
        return paymentRepository.findAllByOrderByCreatedAtDescIdDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public PaymentResponse createPayment(
            Long bookingId,
            String email,
            PaymentCreateRequest request) {
        Booking booking = findAccessibleBooking(bookingId, email, false);
        if (booking.getBookingStatus() == BookingStatus.CANCELLED
                || booking.getBookingStatus() == BookingStatus.COMPLETED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment cannot be initiated for a cancelled or completed booking"
            );
        }

        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setAmount(booking.getTotalAmount());
        payment.setCurrency(PAYMENT_CURRENCY);
        payment.setPaymentMethod(request.paymentMethod());
        payment.setPaymentStatus(PaymentStatus.PENDING);
        payment.setTransactionReference(generateTransactionReference());

        try {
            return toResponse(paymentRepository.saveAndFlush(payment));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A payment with this transaction reference already exists",
                    exception
            );
        }
    }

    @Transactional
    public PaymentResponse updatePaymentStatus(Long paymentId, PaymentStatus status) {
        if (status == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Payment status is required"
            );
        }
        if (status != PaymentStatus.FAILED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "SUCCESS and REFUNDED statuses require confirmation from a trusted payment provider"
            );
        }

        Payment payment = paymentRepository.findWithBookingById(paymentId)
                .orElseThrow(() -> paymentNotFound(paymentId));
        if (payment.getPaymentStatus() != PaymentStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Payment status cannot be changed from "
                            + payment.getPaymentStatus() + " to " + status
            );
        }

        payment.setPaymentStatus(PaymentStatus.FAILED);
        return toResponse(paymentRepository.save(payment));
    }

    private Booking findAccessibleBooking(
            Long bookingId,
            String email,
            boolean paymentManager) {
        Booking booking = bookingRepository.findWithDetailsById(bookingId)
                .orElseThrow(() -> bookingNotFound(bookingId));
        if (paymentManager) {
            return booking;
        }

        User customer = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Customer profile not found"
                ));
        if (customer.getRole().getName() != RoleName.CUSTOMER
                || !Boolean.TRUE.equals(customer.getIsActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "An active customer account is required"
            );
        }
        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw bookingNotFound(bookingId);
        }
        return booking;
    }

    private String generateTransactionReference() {
        for (int attempt = 0; attempt < MAX_REFERENCE_ATTEMPTS; attempt++) {
            String reference = "TD-PAY-" + UUID.randomUUID()
                    .toString()
                    .replace("-", "")
                    .toUpperCase(Locale.ROOT);
            if (!paymentRepository.existsByTransactionReference(reference)) {
                return reference;
            }
        }
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Could not allocate a unique payment transaction reference"
        );
    }

    private PaymentResponse toResponse(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getBooking().getId(),
                payment.getBooking().getBookingReference(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getPaymentMethod(),
                payment.getTransactionReference(),
                payment.getPaymentStatus(),
                payment.getPaidAt(),
                payment.getCreatedAt()
        );
    }

    private ResponseStatusException bookingNotFound(Long bookingId) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Booking not found: " + bookingId
        );
    }

    private ResponseStatusException paymentNotFound(Long paymentId) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Payment not found: " + paymentId
        );
    }
}
