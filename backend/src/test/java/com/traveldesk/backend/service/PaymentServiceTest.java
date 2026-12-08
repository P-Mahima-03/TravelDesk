package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.payment.PaymentCreateRequest;
import com.traveldesk.backend.dto.payment.PaymentResponse;
import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Payment;
import com.traveldesk.backend.entity.Role;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.BookingStatus;
import com.traveldesk.backend.enums.PaymentMethod;
import com.traveldesk.backend.enums.PaymentStatus;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.PaymentRepository;
import com.traveldesk.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private PaymentService paymentService;

    private User customer;
    private Booking booking;

    @BeforeEach
    void setUp() {
        Role role = new Role();
        role.setName(RoleName.CUSTOMER);
        customer = new User();
        customer.setId(12L);
        customer.setEmail("alex@example.com");
        customer.setRole(role);
        customer.setIsActive(true);

        booking = new Booking();
        booking.setId(31L);
        booking.setBookingReference("TD-BOOKING31");
        booking.setCustomer(customer);
        booking.setTotalAmount(new BigDecimal("725.50"));
        booking.setBookingStatus(BookingStatus.PENDING);
    }

    @Test
    void createsPendingPaymentUsingTrustedBookingAmount() {
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(paymentRepository.existsByTransactionReference(anyString()))
                .thenReturn(false);
        when(paymentRepository.saveAndFlush(any(Payment.class)))
                .thenAnswer(invocation -> {
                    Payment saved = invocation.getArgument(0);
                    saved.setId(8L);
                    return saved;
                });

        PaymentResponse response = paymentService.createPayment(
                31L,
                customer.getEmail(),
                new PaymentCreateRequest(PaymentMethod.UPI)
        );

        ArgumentCaptor<Payment> paymentCaptor = ArgumentCaptor.forClass(Payment.class);
        verify(paymentRepository).saveAndFlush(paymentCaptor.capture());
        Payment saved = paymentCaptor.getValue();
        assertEquals(new BigDecimal("725.50"), saved.getAmount());
        assertEquals("USD", saved.getCurrency());
        assertEquals(PaymentStatus.PENDING, saved.getPaymentStatus());
        assertEquals(PaymentMethod.UPI, saved.getPaymentMethod());
        assertNotNull(saved.getTransactionReference());
        assertEquals(31L, response.bookingId());
        assertEquals("TD-BOOKING31", response.bookingReference());
        assertEquals(new BigDecimal("725.50"), response.amount());
        assertEquals("USD", response.currency());
        assertEquals(PaymentStatus.PENDING, response.paymentStatus());
        assertEquals(PaymentMethod.UPI, response.paymentMethod());
        assertEquals(saved.getTransactionReference(), response.transactionReference());
    }

    @Test
    void preventsCustomersFromViewingAnotherCustomersPayments() {
        User otherCustomer = new User();
        otherCustomer.setId(15L);
        otherCustomer.setEmail("other@example.com");
        otherCustomer.setRole(customer.getRole());
        otherCustomer.setIsActive(true);
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(otherCustomer.getEmail()))
                .thenReturn(Optional.of(otherCustomer));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> paymentService.listBookingPayments(
                        31L,
                        otherCustomer.getEmail(),
                        false
                )
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(paymentRepository, never())
                .findByBooking_IdOrderByCreatedAtDescIdDesc(31L);
    }

    @Test
    void letsManagersViewPaymentsAcrossBookings() {
        Payment payment = payment(8L, PaymentStatus.PENDING);
        when(paymentRepository.findAllByOrderByCreatedAtDescIdDesc())
                .thenReturn(List.of(payment));

        List<PaymentResponse> responses = paymentService.listAllPayments();

        assertEquals(1, responses.size());
        assertEquals("TD-BOOKING31", responses.get(0).bookingReference());
        verify(userRepository, never()).findByEmail(anyString());
    }

    @Test
    void rejectsDuplicateGeneratedTransactionReferences() {
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(paymentRepository.existsByTransactionReference(anyString()))
                .thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> paymentService.createPayment(
                        31L,
                        customer.getEmail(),
                        new PaymentCreateRequest(PaymentMethod.CARD)
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(paymentRepository, never()).saveAndFlush(any(Payment.class));
    }

    @Test
    void rejectsPaymentCreationForCancelledBookings() {
        booking.setBookingStatus(BookingStatus.CANCELLED);
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> paymentService.createPayment(
                        31L,
                        customer.getEmail(),
                        new PaymentCreateRequest(PaymentMethod.CARD)
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(paymentRepository, never()).saveAndFlush(any(Payment.class));
    }

    @Test
    void allowsManagersToMarkPendingPaymentsFailedButNotSuccessful() {
        Payment payment = payment(8L, PaymentStatus.PENDING);
        when(paymentRepository.findWithBookingById(8L)).thenReturn(Optional.of(payment));
        when(paymentRepository.save(any(Payment.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        PaymentResponse response = paymentService.updatePaymentStatus(
                8L,
                PaymentStatus.FAILED
        );

        assertEquals(PaymentStatus.FAILED, response.paymentStatus());
        assertNull(response.paidAt());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> paymentService.updatePaymentStatus(8L, PaymentStatus.SUCCESS)
        );
        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());

        ResponseStatusException refundException = assertThrows(
                ResponseStatusException.class,
                () -> paymentService.updatePaymentStatus(8L, PaymentStatus.REFUNDED)
        );
        assertEquals(HttpStatus.CONFLICT, refundException.getStatusCode());
    }

    @Test
    void preventsInvalidStatusTransitions() {
        Payment payment = payment(8L, PaymentStatus.FAILED);
        when(paymentRepository.findWithBookingById(8L)).thenReturn(Optional.of(payment));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> paymentService.updatePaymentStatus(8L, PaymentStatus.FAILED)
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(paymentRepository, never()).save(any(Payment.class));
    }

    private Payment payment(Long id, PaymentStatus status) {
        Payment payment = new Payment();
        payment.setId(id);
        payment.setBooking(booking);
        payment.setAmount(booking.getTotalAmount());
        payment.setCurrency("USD");
        payment.setPaymentMethod(PaymentMethod.CARD);
        payment.setPaymentStatus(status);
        payment.setTransactionReference("TD-PAY-REFERENCE-" + id);
        return payment;
    }
}
