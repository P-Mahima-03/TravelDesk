package com.traveldesk.backend.service;

import com.traveldesk.backend.dto.review.PublicReviewResponse;
import com.traveldesk.backend.dto.review.ReviewRequest;
import com.traveldesk.backend.dto.review.ReviewResponse;
import com.traveldesk.backend.entity.Booking;
import com.traveldesk.backend.entity.Review;
import com.traveldesk.backend.entity.User;
import com.traveldesk.backend.enums.BookingStatus;
import com.traveldesk.backend.enums.ReviewStatus;
import com.traveldesk.backend.enums.RoleName;
import com.traveldesk.backend.repository.BookingRepository;
import com.traveldesk.backend.repository.ReviewRepository;
import com.traveldesk.backend.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class ReviewService {

    private final BookingRepository bookingRepository;
    private final ReviewRepository reviewRepository;
    private final UserRepository userRepository;

    public ReviewService(
            BookingRepository bookingRepository,
            ReviewRepository reviewRepository,
            UserRepository userRepository) {
        this.bookingRepository = bookingRepository;
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public ReviewResponse createReview(
            Long bookingId,
            String email,
            ReviewRequest request) {
        User customer = findCustomer(email);
        Booking booking = bookingRepository.findWithDetailsById(bookingId)
                .orElseThrow(() -> bookingNotFound(bookingId));
        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw bookingNotFound(bookingId);
        }
        if (booking.getBookingStatus() == BookingStatus.CANCELLED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A cancelled booking is not eligible for a review"
            );
        }
        validateTravelPeriodEnded(booking);
        if (reviewRepository.existsByBooking_Id(bookingId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A review has already been submitted for this booking"
            );
        }

        Review review = new Review();
        review.setBooking(booking);
        review.setCustomer(customer);
        review.setTravelPackage(booking.getTravelPackage());
        review.setReviewStatus(ReviewStatus.PENDING);
        applyRequest(review, request);

        try {
            return toResponse(reviewRepository.saveAndFlush(review));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A review has already been submitted for this booking",
                    exception
            );
        }
    }

    public List<ReviewResponse> listCustomerReviews(String email) {
        User customer = findCustomer(email);
        return reviewRepository.findByCustomer_IdOrderByCreatedAtDescIdDesc(customer.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ReviewResponse updateCustomerReview(
            Long reviewId,
            String email,
            ReviewRequest request) {
        User customer = findCustomer(email);
        Review review = reviewRepository
                .findByIdAndCustomer_Id(reviewId, customer.getId())
                .orElseThrow(() -> reviewNotFound(reviewId));

        applyRequest(review, request);
        review.setReviewStatus(ReviewStatus.PENDING);
        return toResponse(reviewRepository.save(review));
    }

    public List<PublicReviewResponse> listApprovedReviews(
            Long packageId,
            Integer rating) {
        validatePublicFilters(packageId, rating);
        return reviewRepository.findApprovedReviews(
                        ReviewStatus.APPROVED,
                        packageId,
                        rating
                )
                .stream()
                .map(this::toPublicResponse)
                .toList();
    }

    public PublicReviewResponse getApprovedReview(Long reviewId) {
        Review review = reviewRepository
                .findByIdAndReviewStatus(reviewId, ReviewStatus.APPROVED)
                .orElseThrow(() -> reviewNotFound(reviewId));
        return toPublicResponse(review);
    }

    public List<ReviewResponse> listAllReviews() {
        return reviewRepository.findAllByOrderByCreatedAtDescIdDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ReviewResponse moderateReview(Long reviewId, ReviewStatus status) {
        if (status != ReviewStatus.APPROVED && status != ReviewStatus.REJECTED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Review status must be APPROVED or REJECTED"
            );
        }

        Review review = reviewRepository.findWithDetailsById(reviewId)
                .orElseThrow(() -> reviewNotFound(reviewId));
        review.setReviewStatus(status);
        return toResponse(reviewRepository.save(review));
    }

    @Transactional
    public void deleteReview(Long reviewId) {
        Review review = reviewRepository.findWithDetailsById(reviewId)
                .orElseThrow(() -> reviewNotFound(reviewId));
        reviewRepository.delete(review);
    }

    private User findCustomer(String email) {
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
        return customer;
    }

    private void validateTravelPeriodEnded(Booking booking) {
        Integer durationDays = booking.getTravelPackage().getDurationDays();
        if (booking.getTravelDate() == null
                || durationDays == null
                || durationDays < 1) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "The booking travel period is unavailable"
            );
        }

        LocalDate firstDateAfterTravel = booking.getTravelDate()
                .plusDays(durationDays);
        if (LocalDate.now().isBefore(firstDateAfterTravel)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "A review can be submitted after the booked travel period ends"
            );
        }
    }

    private void validatePublicFilters(Long packageId, Integer rating) {
        if (packageId != null && packageId < 1) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Package ID must be positive"
            );
        }
        if (rating != null && (rating < 1 || rating > 5)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Rating must be between 1 and 5"
            );
        }
    }

    private void applyRequest(Review review, ReviewRequest request) {
        review.setRating(request.rating());
        review.setTitle(request.title().trim());
        review.setComment(request.comment().trim());
    }

    private ReviewResponse toResponse(Review review) {
        return new ReviewResponse(
                review.getId(),
                review.getBooking().getId(),
                review.getCustomer().getId(),
                review.getTravelPackage().getId(),
                review.getTravelPackage().getTitle(),
                review.getRating(),
                review.getTitle(),
                review.getComment(),
                review.getReviewStatus(),
                review.getCreatedAt(),
                review.getUpdatedAt()
        );
    }

    private PublicReviewResponse toPublicResponse(Review review) {
        return new PublicReviewResponse(
                review.getId(),
                review.getTravelPackage().getId(),
                review.getTravelPackage().getTitle(),
                review.getTravelPackage().getDestination().getName(),
                review.getRating(),
                review.getTitle(),
                review.getComment(),
                review.getCreatedAt()
        );
    }

    private ResponseStatusException bookingNotFound(Long bookingId) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Booking not found: " + bookingId
        );
    }

    private ResponseStatusException reviewNotFound(Long reviewId) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Review not found: " + reviewId
        );
    }
}
