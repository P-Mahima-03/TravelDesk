package com.traveldesk.backend.repository;

import com.traveldesk.backend.entity.Review;
import com.traveldesk.backend.enums.ReviewStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    boolean existsByBooking_Id(Long bookingId);

    @EntityGraph(attributePaths = {
            "booking",
            "travelPackage",
            "customer"
    })
    List<Review> findByCustomer_IdOrderByCreatedAtDescIdDesc(Long customerId);

    @EntityGraph(attributePaths = {
            "booking",
            "travelPackage",
            "customer"
    })
    Optional<Review> findByIdAndCustomer_Id(Long id, Long customerId);

    @EntityGraph(attributePaths = {
            "booking",
            "travelPackage",
            "customer"
    })
    List<Review> findAllByOrderByCreatedAtDescIdDesc();

    @EntityGraph(attributePaths = {
            "travelPackage",
            "travelPackage.destination"
    })
    @Query("""
            select review
            from Review review
            where review.reviewStatus = :status
              and (:packageId is null or review.travelPackage.id = :packageId)
              and (:rating is null or review.rating = :rating)
            order by review.createdAt desc, review.id desc
            """)
    List<Review> findApprovedReviews(
            @Param("status") ReviewStatus status,
            @Param("packageId") Long packageId,
            @Param("rating") Integer rating);

    @EntityGraph(attributePaths = {
            "travelPackage",
            "travelPackage.destination"
    })
    Optional<Review> findByIdAndReviewStatus(Long id, ReviewStatus status);

    @EntityGraph(attributePaths = {
            "booking",
            "travelPackage",
            "customer"
    })
    Optional<Review> findWithDetailsById(Long id);
}
