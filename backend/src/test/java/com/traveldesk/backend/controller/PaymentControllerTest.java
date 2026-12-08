package com.traveldesk.backend.controller;

import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Destination;
import com.traveldesk.backend.entity.Payment;
import com.traveldesk.backend.entity.Role;
import com.traveldesk.backend.entity.TravelPackage;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.BookingStatus;
import com.traveldesk.backend.enums.PaymentMethod;
import com.traveldesk.backend.enums.PaymentStatus;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.DestinationRepository;
import com.traveldesk.backend.repository.PaymentRepository;
import com.traveldesk.backend.repository.RoleRepository;
import com.traveldesk.backend.repository.TravelPackageRepository;
import com.traveldesk.backend.repository.UserRepository;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.concurrent.atomic.AtomicLong;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PaymentControllerTest {

    private static final AtomicLong SEQUENCE = new AtomicLong();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private DestinationRepository destinationRepository;

    @Autowired
    private TravelPackageRepository travelPackageRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void customerCreatesPendingPaymentAtTheBookingAmount()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(customer);

        mockMvc.perform(post("/api/bookings/{bookingId}/payments", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "paymentMethod": "UPI",
                                  "amount": 0.01,
                                  "paymentStatus": "SUCCESS",
                                  "transactionReference": "customer-forged-reference"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location",
                        startsWith("/api/bookings/" + booking.getId() + "/payments/")))
                .andExpect(jsonPath("$.bookingId").value(booking.getId()))
                .andExpect(jsonPath("$.bookingReference").value(booking.getBookingReference()))
                .andExpect(jsonPath("$.amount").value(725.5))
                .andExpect(jsonPath("$.currency").value("USD"))
                .andExpect(jsonPath("$.paymentMethod").value("UPI"))
                .andExpect(jsonPath("$.transactionReference").value(startsWith("TD-PAY-")))
                .andExpect(jsonPath("$.paymentStatus").value("PENDING"))
                .andExpect(jsonPath("$.paidAt").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.createdAt").exists());
    }

    @Test
    void customerCanOnlyViewTheirOwnBookingPayments() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User bookingOwner = saveUser(RoleName.CUSTOMER);
        Booking ownBooking = saveBooking(customer);
        Booking otherBooking = saveBooking(bookingOwner);
        savePayment(ownBooking, "TD-PAY-OWN");
        savePayment(otherBooking, "TD-PAY-OTHER");

        mockMvc.perform(get("/api/bookings/{bookingId}/payments", ownBooking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].bookingId").value(ownBooking.getId()))
                .andExpect(jsonPath("$[1]").doesNotExist());

        mockMvc.perform(get("/api/bookings/{bookingId}/payments", otherBooking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isNotFound());
    }

    @Test
    void managersCanViewPaymentsAcrossBookingsAndSupportStaffCannot()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User agent = saveUser(RoleName.TRAVEL_AGENT);
        User support = saveUser(RoleName.SUPPORT_STAFF);
        Booking booking = saveBooking(customer);
        savePayment(booking, "TD-PAY-MANAGER");

        mockMvc.perform(get("/api/payments")
                        .with(user(authenticatedUser(agent, "ROLE_TRAVEL_AGENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].bookingReference")
                        .value(booking.getBookingReference()));

        mockMvc.perform(get("/api/bookings/{bookingId}/payments", booking.getId())
                        .with(user(authenticatedUser(support, "ROLE_SUPPORT_STAFF"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/payments")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void managersCanMarkPendingPaymentsFailedButCannotMarkThemSuccessful()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User admin = saveUser(RoleName.ADMIN);
        Booking booking = saveBooking(customer);
        Payment payment = savePayment(booking, "TD-PAY-STATUS");

        mockMvc.perform(patch("/api/payments/{paymentId}/status", payment.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"FAILED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("FAILED"))
                .andExpect(jsonPath("$.paidAt").value(org.hamcrest.Matchers.nullValue()));

        mockMvc.perform(patch("/api/payments/{paymentId}/status", payment.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"SUCCESS"}
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value(startsWith(
                        "SUCCESS and REFUNDED statuses require confirmation")));

        mockMvc.perform(patch("/api/payments/{paymentId}/status", payment.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"FAILED"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void validatesRequiredPaymentMethodAndRejectsUnauthenticatedRequests()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(customer);

        mockMvc.perform(post("/api/bookings/{bookingId}/payments", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        mockMvc.perform(get("/api/bookings/{bookingId}/payments", booking.getId()))
                .andExpect(status().isUnauthorized());
    }

    private User saveUser(RoleName roleName) {
        Role role = roleRepository.findByName(roleName).orElseGet(() -> {
            Role newRole = new Role();
            newRole.setName(roleName);
            return roleRepository.save(newRole);
        });
        User user = new User();
        user.setRole(role);
        user.setFirstName("Test");
        user.setLastName("Payment");
        user.setEmail("payment-" + SEQUENCE.incrementAndGet() + "@example.com");
        user.setPassword("unused");
        user.setIsActive(true);
        return userRepository.save(user);
    }

    private Booking saveBooking(User customer) {
        Destination destination = new Destination();
        destination.setName("Kyoto " + SEQUENCE.incrementAndGet());
        destination.setCity("Kyoto");
        destination.setCountry("Japan");
        destination.setIsActive(true);
        destination = destinationRepository.save(destination);

        TravelPackage travelPackage = new TravelPackage();
        travelPackage.setDestination(destination);
        travelPackage.setTitle("Temple Walk " + SEQUENCE.incrementAndGet());
        travelPackage.setDescription("Guided visit");
        travelPackage.setDurationDays(5);
        travelPackage.setBasePrice(new BigDecimal("725.50"));
        travelPackage.setMaxCapacity(10);
        travelPackage.setIsActive(true);
        travelPackage = travelPackageRepository.save(travelPackage);

        Booking booking = new Booking();
        booking.setBookingReference("TD-" + java.util.UUID.randomUUID()
                .toString().replace("-", "").toUpperCase());
        booking.setCustomer(customer);
        booking.setTravelPackage(travelPackage);
        booking.setTravelDate(LocalDate.now().plusDays(30));
        booking.setNumberOfTravellers(1);
        booking.setTotalAmount(travelPackage.getBasePrice());
        booking.setBookingStatus(BookingStatus.PENDING);
        return bookingRepository.save(booking);
    }

    private Payment savePayment(Booking booking, String reference) {
        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setAmount(booking.getTotalAmount());
        payment.setCurrency("USD");
        payment.setPaymentMethod(PaymentMethod.CARD);
        payment.setTransactionReference(reference);
        payment.setPaymentStatus(PaymentStatus.PENDING);
        return paymentRepository.saveAndFlush(payment);
    }

    private UserDetails authenticatedUser(User user, String authority) {
        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password("unused")
                .authorities(authority)
                .build();
    }
}
