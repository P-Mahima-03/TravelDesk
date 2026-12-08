package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.review.ReviewRequest;
import com.traveldesk.backend.dto.review.ReviewResponse;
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
import com.traveldesk.backend.repository.ReviewRepository;
import com.traveldesk.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReviewServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private ReviewRepository reviewRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private ReviewService reviewService;

    private User customer;
    private Booking booking;
    private TravelPackage travelPackage;

    @BeforeEach
    void setUp() {
        Role role = new Role();
        role.setName(RoleName.CUSTOMER);
        customer = new User();
        customer.setId(12L);
        customer.setEmail("alex@example.com");
        customer.setRole(role);
        customer.setIsActive(true);

        Destination destination = new Destination();
        destination.setName("Kyoto");
        travelPackage = new TravelPackage();
        travelPackage.setId(9L);
        travelPackage.setTitle("Temple Walk");
        travelPackage.setDestination(destination);
        travelPackage.setDurationDays(5);

        booking = new Booking();
        booking.setId(31L);
        booking.setCustomer(customer);
        booking.setTravelPackage(travelPackage);
        booking.setTravelDate(LocalDate.now().minusDays(10));
        booking.setBookingStatus(BookingStatus.CONFIRMED);
    }

    @Test
    void createsPendingReviewForCustomersEligibleBooking() {
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(reviewRepository.existsByBooking_Id(31L)).thenReturn(false);
        when(reviewRepository.saveAndFlush(any(Review.class)))
                .thenAnswer(invocation -> {
                    Review saved = invocation.getArgument(0);
                    saved.setId(8L);
                    return saved;
                });

        ReviewResponse response = reviewService.createReview(
                31L,
                customer.getEmail(),
                request(5, "  Great trip  ", "  A wonderful visit.  ")
        );

        ArgumentCaptor<Review> reviewCaptor = ArgumentCaptor.forClass(Review.class);
        verify(reviewRepository).saveAndFlush(reviewCaptor.capture());
        Review saved = reviewCaptor.getValue();
        assertEquals(booking, saved.getBooking());
        assertEquals(customer, saved.getCustomer());
        assertEquals(travelPackage, saved.getTravelPackage());
        assertEquals(ReviewStatus.PENDING, saved.getReviewStatus());
        assertEquals("Great trip", saved.getTitle());
        assertEquals("A wonderful visit.", saved.getComment());
        assertEquals(31L, response.bookingId());
        assertEquals(12L, response.customerId());
        assertEquals(9L, response.packageId());
        assertEquals(ReviewStatus.PENDING, response.status());
    }

    @Test
    void rejectsReviewsBeforeTravelPeriodHasEnded() {
        booking.setTravelDate(LocalDate.now().minusDays(2));
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.createReview(
                        31L,
                        customer.getEmail(),
                        request(4, "Not yet", "The trip has not ended.")
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(reviewRepository, never()).saveAndFlush(any(Review.class));
    }

    @Test
    void preventsCustomersFromReviewingAnotherCustomersBooking() {
        User otherCustomer = new User();
        otherCustomer.setId(15L);
        otherCustomer.setEmail("other@example.com");
        otherCustomer.setRole(customer.getRole());
        otherCustomer.setIsActive(true);
        when(userRepository.findByEmail(otherCustomer.getEmail()))
                .thenReturn(Optional.of(otherCustomer));
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.createReview(
                        31L,
                        otherCustomer.getEmail(),
                        request(5, "Not theirs", "This should not be accepted.")
                )
        );

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(reviewRepository, never()).existsByBooking_Id(31L);
    }

    @Test
    void preventsDuplicateReviewsForTheSameBooking() {
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(reviewRepository.existsByBooking_Id(31L)).thenReturn(true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.createReview(
                        31L,
                        customer.getEmail(),
                        request(4, "Another review", "Duplicate content.")
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(reviewRepository, never()).saveAndFlush(any(Review.class));
    }

    @Test
    void handlesDuplicateReviewRaceUsingTheDatabaseConstraint() {
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(bookingRepository.findWithDetailsById(31L)).thenReturn(Optional.of(booking));
        when(reviewRepository.existsByBooking_Id(31L)).thenReturn(false);
        when(reviewRepository.saveAndFlush(any(Review.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate booking review"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.createReview(
                        31L,
                        customer.getEmail(),
                        request(4, "Race", "Concurrent duplicate.")
                )
        );

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
    }

    @Test
    void updatesOnlyTheCustomersOwnReviewAndRequiresRemoderation() {
        Review review = review(8L, ReviewStatus.APPROVED);
        when(userRepository.findByEmail(customer.getEmail()))
                .thenReturn(Optional.of(customer));
        when(reviewRepository.findByIdAndCustomer_Id(8L, customer.getId()))
                .thenReturn(Optional.of(review));
        when(reviewRepository.save(any(Review.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ReviewResponse response = reviewService.updateCustomerReview(
                8L,
                customer.getEmail(),
                request(3, "Updated title", "Updated comment.")
        );

        assertEquals(3, response.rating());
        assertEquals("Updated title", response.title());
        assertEquals(ReviewStatus.PENDING, response.status());

        when(reviewRepository.findByIdAndCustomer_Id(9L, customer.getId()))
                .thenReturn(Optional.empty());
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.updateCustomerReview(
                        9L,
                        customer.getEmail(),
                        request(3, "Not theirs", "Not allowed.")
                )
        );
        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    void returnsOnlyApprovedReviewsAndValidatesPublicFilters() {
        Review approved = review(8L, ReviewStatus.APPROVED);
        when(reviewRepository.findApprovedReviews(
                ReviewStatus.APPROVED,
                9L,
                5
        )).thenReturn(List.of(approved));

        var responses = reviewService.listApprovedReviews(9L, 5);

        assertEquals(1, responses.size());
        assertEquals("Temple Walk", responses.get(0).packageTitle());
        assertEquals("Kyoto", responses.get(0).destinationName());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.listApprovedReviews(9L, 6)
        );
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    void allowsModerationAndRejectsPendingAsAModerationDecision() {
        Review review = review(8L, ReviewStatus.PENDING);
        when(reviewRepository.findWithDetailsById(8L)).thenReturn(Optional.of(review));
        when(reviewRepository.save(any(Review.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ReviewResponse response = reviewService.moderateReview(
                8L,
                ReviewStatus.APPROVED
        );
        assertEquals(ReviewStatus.APPROVED, response.status());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> reviewService.moderateReview(8L, ReviewStatus.PENDING)
        );
        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    private ReviewRequest request(int rating, String title, String comment) {
        return new ReviewRequest(rating, title, comment);
    }

    private Review review(Long id, ReviewStatus status) {
        Review review = new Review();
        review.setId(id);
        review.setBooking(booking);
        review.setCustomer(customer);
        review.setTravelPackage(travelPackage);
        review.setRating(5);
        review.setTitle("Great trip");
        review.setComment("A wonderful visit.");
        review.setReviewStatus(status);
        return review;
    }
}
