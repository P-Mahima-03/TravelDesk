package com.traveldesk.backend.controller;

import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Destination;
import com.traveldesk.backend.entity.Review;
import com.traveldesk.backend.entity.Role;
import com.traveldesk.backend.entity.TravelPackage;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.BookingStatus;
import com.traveldesk.backend.enums.ReviewStatus;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.DestinationRepository;
import com.traveldesk.backend.repository.ReviewRepository;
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

import java.time.LocalDate;
import java.util.concurrent.atomic.AtomicLong;

import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ReviewControllerTest {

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
    private ReviewRepository reviewRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Test
    void customerCanCreateAndUpdateAReviewAfterTheirBookingPeriodEnds()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(customer, LocalDate.now().minusDays(20));

        mockMvc.perform(post("/api/bookings/{bookingId}/reviews", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewJson(5, "  Great trip  ", "  A wonderful visit.  ")))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location",
                        startsWith("/api/reviews/")))
                .andExpect(jsonPath("$.bookingId").value(booking.getId()))
                .andExpect(jsonPath("$.customerId").value(customer.getId()))
                .andExpect(jsonPath("$.packageId").value(booking.getTravelPackage().getId()))
                .andExpect(jsonPath("$.rating").value(5))
                .andExpect(jsonPath("$.title").value("Great trip"))
                .andExpect(jsonPath("$.comment").value("A wonderful visit."))
                .andExpect(jsonPath("$.status").value("PENDING"));

        Review review = reviewRepository
                .findByCustomer_IdOrderByCreatedAtDescIdDesc(customer.getId())
                .get(0);

        mockMvc.perform(get("/api/reviews/my")
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(review.getId()))
                .andExpect(jsonPath("$[0].status").value("PENDING"));

        mockMvc.perform(put("/api/reviews/{reviewId}", review.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewJson(4, "Updated title", "Updated review.")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rating").value(4))
                .andExpect(jsonPath("$.title").value("Updated title"))
                .andExpect(jsonPath("$.status").value("PENDING"));
    }

    @Test
    void customersCannotCreateReviewsForOtherCustomersBookingsOrUpdateTheirReviews()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User bookingOwner = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(bookingOwner, LocalDate.now().minusDays(20));
        Review review = saveReview(booking, ReviewStatus.PENDING, 4);

        mockMvc.perform(post("/api/bookings/{bookingId}/reviews", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewJson(4, "Not theirs", "No access.")))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/reviews/{reviewId}", review.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewJson(4, "Not theirs", "No access.")))
                .andExpect(status().isNotFound());
    }

    @Test
    void rejectsDuplicateReviewsAndReviewsBeforeTheTripEnds() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking reviewedBooking = saveBooking(customer, LocalDate.now().minusDays(20));
        saveReview(reviewedBooking, ReviewStatus.PENDING, 5);

        mockMvc.perform(post("/api/bookings/{bookingId}/reviews", reviewedBooking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewJson(4, "Second review", "Duplicate.")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value(
                        "A review has already been submitted for this booking"));

        Booking futureBooking = saveBooking(customer, LocalDate.now().minusDays(1));
        mockMvc.perform(post("/api/bookings/{bookingId}/reviews", futureBooking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewJson(4, "Too early", "Travel period is open.")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value(
                        "A review can be submitted after the booked travel period ends"));
    }

    @Test
    void publicEndpointsReturnOnlyApprovedReviewsAndFilterByPackageAndRating()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking approvedBooking = saveBooking(customer, LocalDate.now().minusDays(20));
        Booking pendingBooking = saveBooking(customer, LocalDate.now().minusDays(20));
        Review approved = saveReview(approvedBooking, ReviewStatus.APPROVED, 5);
        saveReview(pendingBooking, ReviewStatus.PENDING, 5);

        mockMvc.perform(get("/api/reviews")
                        .param("packageId", approvedBooking.getTravelPackage().getId().toString())
                        .param("rating", "5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(approved.getId()))
                .andExpect(jsonPath("$[0].packageTitle")
                        .value(approvedBooking.getTravelPackage().getTitle()))
                .andExpect(jsonPath("$[0].destinationName")
                        .value(approvedBooking.getTravelPackage()
                                .getDestination().getName()))
                .andExpect(jsonPath("$[0].rating").value(5))
                .andExpect(jsonPath("$[0].bookingId").doesNotExist())
                .andExpect(jsonPath("$[1]").doesNotExist());

        mockMvc.perform(get("/api/reviews/{reviewId}", approved.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(approved.getId()));

        Review pending = reviewRepository
                .findByCustomer_IdOrderByCreatedAtDescIdDesc(customer.getId())
                .stream()
                .filter(item -> item.getReviewStatus() == ReviewStatus.PENDING)
                .findFirst()
                .orElseThrow();
        mockMvc.perform(get("/api/reviews/{reviewId}", pending.getId()))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/reviews").param("rating", "6"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void onlyAdminsCanModerateAndManageReviews() throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        User admin = saveUser(RoleName.ADMIN);
        User agent = saveUser(RoleName.TRAVEL_AGENT);
        Booking booking = saveBooking(customer, LocalDate.now().minusDays(20));
        Review review = saveReview(booking, ReviewStatus.PENDING, 5);

        mockMvc.perform(get("/api/reviews/management")
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].status").value("PENDING"));

        mockMvc.perform(patch("/api/reviews/{reviewId}/moderation", review.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"APPROVED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        mockMvc.perform(get("/api/reviews/{reviewId}", review.getId()))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/reviews/{reviewId}/moderation", review.getId())
                        .with(user(authenticatedUser(agent, "ROLE_TRAVEL_AGENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"REJECTED"}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/reviews/{reviewId}", review.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/reviews/{reviewId}", review.getId())
                        .with(user(authenticatedUser(admin, "ROLE_ADMIN"))))
                .andExpect(status().isNoContent());
    }

    @Test
    void validatesReviewFieldsAndRequiresAuthenticationForCustomerActions()
            throws Exception {
        User customer = saveUser(RoleName.CUSTOMER);
        Booking booking = saveBooking(customer, LocalDate.now().minusDays(20));

        mockMvc.perform(post("/api/bookings/{bookingId}/reviews", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewJson(0, " ", " ")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        mockMvc.perform(post("/api/bookings/{bookingId}/reviews", booking.getId())
                        .with(user(authenticatedUser(customer, "ROLE_CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewJson(6, "T".repeat(121), "C".repeat(2001))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"));

        mockMvc.perform(post("/api/bookings/{bookingId}/reviews", booking.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(reviewJson(5, "Title", "Comment")))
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
        user.setLastName("Reviewer");
        user.setEmail("review-" + SEQUENCE.incrementAndGet() + "@example.com");
        user.setPassword("unused");
        user.setIsActive(true);
        return userRepository.save(user);
    }

    private Booking saveBooking(User customer, LocalDate travelDate) {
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
        travelPackage.setBasePrice(new java.math.BigDecimal("250.00"));
        travelPackage.setMaxCapacity(10);
        travelPackage.setIsActive(true);
        travelPackage = travelPackageRepository.save(travelPackage);

        Booking booking = new Booking();
        booking.setBookingReference("TD-" + java.util.UUID.randomUUID()
                .toString().replace("-", "").toUpperCase());
        booking.setCustomer(customer);
        booking.setTravelPackage(travelPackage);
        booking.setTravelDate(travelDate);
        booking.setNumberOfTravellers(1);
        booking.setTotalAmount(travelPackage.getBasePrice());
        booking.setBookingStatus(BookingStatus.CONFIRMED);
        return bookingRepository.save(booking);
    }

    private Review saveReview(
            Booking booking,
            ReviewStatus reviewStatus,
            int rating) {
        Review review = new Review();
        review.setBooking(booking);
        review.setCustomer(booking.getCustomer());
        review.setTravelPackage(booking.getTravelPackage());
        review.setRating(rating);
        review.setTitle("Review " + SEQUENCE.incrementAndGet());
        review.setComment("A useful review comment.");
        review.setReviewStatus(reviewStatus);
        return reviewRepository.saveAndFlush(review);
    }

    private UserDetails authenticatedUser(User user, String authority) {
        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password("unused")
                .authorities(authority)
                .build();
    }

    private String reviewJson(int rating, String title, String comment) {
        return """
                {
                  "rating": %d,
                  "title": "%s",
                  "comment": "%s"
                }
                """.formatted(rating, title, comment);
    }
}
