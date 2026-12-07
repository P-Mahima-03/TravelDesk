import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getBookings } from "../services/bookingService";
import { getCurrentUser } from "../services/packageService";
import {
  deleteReview,
  getReviewsForManagement,
  moderateReview,
} from "../services/reviewService";
import "../styles/ReviewManagement.css";

function getErrorMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage.trim();
  }

  return error?.message || "The request could not be completed. Please try again.";
}

function formatReviewDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function AdminReviewManagement() {
  const [role, setRole] = useState("");
  const [reviews, setReviews] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [bookingContextError, setBookingContextError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let isCurrent = true;

    async function loadReviewManagement() {
      setIsLoading(true);
      setLoadError("");
      setBookingContextError("");

      try {
        const currentUser = await getCurrentUser();
        if (!isCurrent) {
          return;
        }

        setRole(currentUser.role ?? "");
        if (currentUser.role !== "ADMIN") {
          return;
        }

        const [reviewResult, bookingResult] = await Promise.allSettled([
          getReviewsForManagement(),
          getBookings(),
        ]);
        if (!isCurrent) {
          return;
        }
        if (reviewResult.status === "rejected") {
          throw reviewResult.reason;
        }

        setReviews(reviewResult.value);
        if (bookingResult.status === "fulfilled") {
          setBookings(bookingResult.value);
        } else {
          setBookingContextError(getErrorMessage(bookingResult.reason));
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

    loadReviewManagement();

    return () => {
      isCurrent = false;
    };
  }, [retryCount]);

  async function handleModerate(review, status) {
    setActionError("");
    setFeedback("");
    setUpdatingId(review.id);

    try {
      const updatedReview = await moderateReview(review.id, status);
      setReviews((current) => current.map((item) => (
        item.id === review.id ? updatedReview : item
      )));
      setFeedback(`Review ${status.toLowerCase()}.`);
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(review) {
    const confirmed = window.confirm(
      `Delete the review "${review.title}"? This action cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }

    setActionError("");
    setFeedback("");
    setDeletingId(review.id);

    try {
      await deleteReview(review.id);
      setReviews((current) => current.filter((item) => item.id !== review.id));
      setFeedback("Review deleted.");
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setDeletingId(null);
    }
  }

  const bookingById = new Map(
    bookings.map((booking) => [booking.id, booking]),
  );

  return (
    <main className="review-management-page">
      <header className="review-management-header">
        <Link to="/" className="destinations-brand">TravelDesk</Link>
        <nav className="package-page-nav">
          <Link to="/bookings" className="destinations-home-link">Bookings</Link>
          <Link to="/packages" className="destinations-home-link">Packages</Link>
        </nav>
      </header>

      <section className="review-management-intro">
        <span className="eyebrow">CUSTOMER FEEDBACK</span>
        <h1>Review moderation</h1>
        <p>Review and moderate customer feedback before it appears publicly.</p>
      </section>

      {isLoading ? (
        <section className="review-management-content">
          <p className="review-state" role="status">Loading reviews...</p>
        </section>
      ) : loadError ? (
        <section className="review-management-content">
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
        </section>
      ) : role !== "ADMIN" ? (
        <section className="review-management-content">
          <p className="review-state review-state--error" role="alert">
            Review moderation is available to administrators only.
          </p>
        </section>
      ) : (
        <section className="review-management-content">
          {bookingContextError && (
            <div className="review-context-warning">
              <p role="alert">
                Customer names are unavailable: {bookingContextError}
              </p>
              <button
                type="button"
                className="review-secondary-button"
                onClick={() => setRetryCount((current) => current + 1)}
              >
                Retry customer details
              </button>
            </div>
          )}
          {actionError && <p className="review-form-error" role="alert">{actionError}</p>}
          {feedback && <p className="review-feedback" role="status">{feedback}</p>}

          {reviews.length === 0 ? (
            <p className="review-state">There are no reviews to moderate.</p>
          ) : (
            <div className="admin-review-list">
              {reviews.map((review) => {
                const booking = bookingById.get(review.bookingId);
                const status = String(review.status ?? "").toUpperCase();

                return (
                  <article className="admin-review-card" key={review.id}>
                    <header className="admin-review-card-header">
                      <div>
                        <p className="admin-review-package">
                          {review.packageTitle} · Package #{review.packageId}
                        </p>
                        <h2>{review.title}</h2>
                      </div>
                      <span className={`review-status review-status--${status.toLowerCase()}`}>
                        {status}
                      </span>
                    </header>
                    <p className="review-rating-display" aria-label={`${review.rating} out of 5 stars`}>
                      {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                      {" "}({review.rating}/5)
                    </p>
                    <p className="admin-review-comment">{review.comment}</p>
                    <dl className="admin-review-facts">
                      <div>
                        <dt>Customer</dt>
                        <dd>
                          {booking?.customerName || `Customer #${review.customerId}`}
                          {" · ID "}
                          {review.customerId}
                        </dd>
                      </div>
                      <div>
                        <dt>Booking</dt>
                        <dd>
                          {booking?.bookingReference || `Booking #${review.bookingId}`}
                        </dd>
                      </div>
                      <div>
                        <dt>Package</dt>
                        <dd>
                          {review.packageTitle}
                          {booking?.destinationName
                            ? ` · ${booking.destinationName}`
                            : ""}
                        </dd>
                      </div>
                      <div>
                        <dt>Submitted</dt>
                        <dd>{formatReviewDate(review.createdAt)}</dd>
                      </div>
                    </dl>
                    <div className="admin-review-actions">
                      {status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            disabled={updatingId !== null || deletingId !== null}
                            onClick={() => handleModerate(review, "APPROVED")}
                          >
                            {updatingId === review.id ? "Updating..." : "Approve"}
                          </button>
                          <button
                            type="button"
                            className="review-reject-button"
                            disabled={updatingId !== null || deletingId !== null}
                            onClick={() => handleModerate(review, "REJECTED")}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="review-delete-button"
                        disabled={updatingId !== null || deletingId !== null}
                        onClick={() => handleDelete(review)}
                      >
                        {deletingId === review.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

export default AdminReviewManagement;
