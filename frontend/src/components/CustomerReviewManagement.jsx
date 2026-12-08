import { useEffect, useState } from "react";
import {
  createBookingReview,
  getMyReviews,
  updateReview,
} from "../services/reviewService";
import ReviewForm from "./ReviewForm";

function getErrorMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage.trim();
  }

  return error?.message || "The request could not be completed. Please try again.";
}

function getFirstReviewDate(travelDate, durationDays) {
  if (!travelDate || !Number.isInteger(durationDays) || durationDays < 1) {
    return null;
  }

  const date = new Date(`${travelDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  date.setDate(date.getDate() + durationDays);
  return date;
}

function formatDate(date) {
  if (!date || Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function formatRating(rating) {
  return `${"★".repeat(rating)}${"☆".repeat(5 - rating)} (${rating}/5)`;
}

function CustomerBookingReview({
  booking,
  packageDuration,
  review,
  onSaved,
}) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [formKey, setFormKey] = useState(0);
  const firstReviewDate = getFirstReviewDate(
    booking.travelDate,
    packageDuration,
  );
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const bookingStatus = String(booking.status ?? "").toUpperCase();
  const canReview = bookingStatus !== "CANCELLED"
    && firstReviewDate !== null
    && today >= firstReviewDate;

  async function handleSubmit(reviewData) {
    const savedReview = review
      ? await updateReview(review.id, reviewData)
      : await createBookingReview(booking.id, reviewData);
    onSaved(savedReview);
    setIsFormOpen(false);
    setFeedback(review
      ? "Your review was updated and will be moderated again."
      : "Your review was submitted and is awaiting moderation.");
  }

  return (
    <article className="customer-review-booking">
      <div className="customer-review-booking-heading">
        <div>
          <p className="review-package-destination">{booking.destinationName}</p>
          <h3>{booking.packageTitle}</h3>
          <p>Booking reference: {booking.bookingReference}</p>
        </div>
        {review && (
          <span className={`review-status review-status--${review.status.toLowerCase()}`}>
            {review.status}
          </span>
        )}
      </div>

      {review ? (
        <>
          <div className="customer-review-content">
            <p className="review-rating-display" aria-label={`${review.rating} out of 5 stars`}>
              {formatRating(review.rating)}
            </p>
            <h4>{review.title}</h4>
            <p>{review.comment}</p>
            <p className="review-date">
              Submitted {formatDate(new Date(review.createdAt))}
            </p>
          </div>
          {!isFormOpen && (
            <button
              type="button"
              className="review-secondary-button"
              onClick={() => {
                setFeedback("");
                setFormKey((current) => current + 1);
                setIsFormOpen(true);
              }}
            >
              Edit review
            </button>
          )}
        </>
      ) : bookingStatus === "CANCELLED" ? (
        <p className="review-eligibility-note">
          Reviews are not available for cancelled bookings.
        </p>
      ) : packageDuration == null ? (
        <p className="review-eligibility-note" role="status">
          Review eligibility cannot be verified because active package details
          are unavailable.
        </p>
      ) : canReview ? (
        !isFormOpen && (
          <button
            type="button"
            className="review-primary-button"
            onClick={() => {
              setFeedback("");
              setFormKey((current) => current + 1);
              setIsFormOpen(true);
            }}
          >
            Write a review
          </button>
        )
      ) : (
        <p className="review-eligibility-note">
          You can submit a review after {formatDate(firstReviewDate)}.
        </p>
      )}

      {feedback && <p className="review-feedback" role="status">{feedback}</p>}
      {isFormOpen && (
        <ReviewForm
          key={`${review?.id ?? "new"}-${formKey}`}
          initialReview={review}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
          submitLabel={review ? "Save changes" : "Submit review"}
        />
      )}
    </article>
  );
}

function CustomerReviewManagement({ bookings, packages }) {
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    async function loadReviews() {
      setIsLoading(true);
      setLoadError("");

      try {
        const results = await getMyReviews();
        if (isCurrent) {
          setReviews(results);
        }
      } catch (requestError) {
        if (isCurrent) {
          setLoadError(getErrorMessage(requestError));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    loadReviews();

    return () => {
      isCurrent = false;
    };
  }, [retryCount]);

  function handleSaved(savedReview) {
    setReviews((current) => {
      const exists = current.some((review) => review.id === savedReview.id);
      return exists
        ? current.map((review) => (
          review.id === savedReview.id ? savedReview : review
        ))
        : [savedReview, ...current];
    });
  }

  return (
    <section className="customer-reviews-section">
      <h2>Your trip reviews</h2>
      <p className="customer-reviews-intro">
        Reviews are visible publicly only after an administrator approves them.
      </p>

      {isLoading ? (
        <p className="review-state" role="status">Loading your reviews...</p>
      ) : loadError ? (
        <div className="review-state review-state--error">
          <p role="alert">{loadError}</p>
          <button
            type="button"
            className="review-primary-button"
            onClick={() => setRetryCount((current) => current + 1)}
          >
            Retry
          </button>
        </div>
      ) : bookings.length === 0 ? (
        <p className="review-state">
          Your eligible booking reviews will appear here after you have a booking.
        </p>
      ) : (
        <div className="customer-review-bookings">
          {bookings.map((booking) => {
            const review = reviews.find(
              (item) => item.bookingId === booking.id,
            );
            const travelPackage = packages.find(
              (item) => String(item.id) === String(booking.packageId),
            );

            return (
              <CustomerBookingReview
                key={booking.id}
                booking={booking}
                packageDuration={travelPackage?.durationDays ?? null}
                review={review}
                onSaved={handleSaved}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

export default CustomerReviewManagement;
