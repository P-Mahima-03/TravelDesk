import { useEffect, useState } from "react";
import { getApprovedReviews } from "../services/reviewService";

function getErrorMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage.trim();
  }

  return error?.message || "Unable to load reviews. Please try again.";
}

function formatDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function ApprovedReviewList({ packageId }) {
  const [reviews, setReviews] = useState([]);
  const [ratingFilter, setRatingFilter] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isCurrent = true;

    async function loadReviews() {
      setIsLoading(true);
      setError("");

      try {
        const results = await getApprovedReviews({
          packageId,
          rating: ratingFilter,
        });
        if (isCurrent) {
          setReviews(results);
        }
      } catch (requestError) {
        if (isCurrent) {
          setError(getErrorMessage(requestError));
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
  }, [packageId, ratingFilter, retryCount]);

  return (
    <section className="approved-reviews-section" aria-labelledby="approved-reviews-title">
      <div className="approved-reviews-heading">
        <div>
          <span className="eyebrow">TRAVELLER STORIES</span>
          <h2 id="approved-reviews-title">Guest reviews</h2>
        </div>
        <label>
          Filter by rating
          <select
            aria-label="Filter approved reviews by rating"
            value={ratingFilter}
            onChange={(event) => setRatingFilter(event.target.value)}
          >
            <option value="">All ratings</option>
            {[5, 4, 3, 2, 1].map((rating) => (
              <option key={rating} value={rating}>{rating} stars</option>
            ))}
          </select>
        </label>
      </div>

      {isLoading ? (
        <p className="review-state" role="status">Loading approved reviews...</p>
      ) : error ? (
        <div className="review-state review-state--error">
          <p role="alert">{error}</p>
          <button
            type="button"
            className="review-primary-button"
            onClick={() => setRetryCount((current) => current + 1)}
          >
            Retry
          </button>
        </div>
      ) : reviews.length === 0 ? (
        <p className="review-state">No approved reviews match this package and rating.</p>
      ) : (
        <div className="approved-review-list">
          {reviews.map((review) => (
            <article className="approved-review-card" key={review.id}>
              <p className="review-rating-display" aria-label={`${review.rating} out of 5 stars`}>
                {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                {" "}({review.rating}/5)
              </p>
              <h3>{review.title}</h3>
              <p className="approved-review-comment">{review.comment}</p>
              <p className="approved-review-package">
                {review.packageTitle} · {review.destinationName}
              </p>
              <p className="review-date">Reviewed {formatDate(review.createdAt)}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default ApprovedReviewList;
