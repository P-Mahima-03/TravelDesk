import { useState } from "react";

function getErrorMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage.trim();
  }

  return error?.message || "The review could not be saved. Please try again.";
}

function ReviewForm({
  initialReview,
  onSubmit,
  onCancel,
  submitLabel = "Submit review",
}) {
  const [rating, setRating] = useState(initialReview?.rating ?? 0);
  const [title, setTitle] = useState(initialReview?.title ?? "");
  const [comment, setComment] = useState(initialReview?.comment ?? "");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");

    if (!Number.isInteger(Number(rating)) || rating < 1 || rating > 5) {
      setFormError("Select a rating from 1 to 5 stars.");
      return;
    }
    if (!title.trim()) {
      setFormError("Review title is required.");
      return;
    }
    if (title.trim().length > 120) {
      setFormError("Review title must be at most 120 characters.");
      return;
    }
    if (!comment.trim()) {
      setFormError("Review comment is required.");
      return;
    }
    if (comment.trim().length > 2000) {
      setFormError("Review comment must be at most 2000 characters.");
      return;
    }

    setIsSaving(true);
    try {
      await onSubmit({
        rating: Number(rating),
        title: title.trim(),
        comment: comment.trim(),
      });
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="review-form" onSubmit={handleSubmit}>
      <fieldset className="review-rating-fieldset">
        <legend>Rating</legend>
        <div className="review-rating-options" role="group" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              type="button"
              key={value}
              className={`review-star-button ${rating >= value ? "is-selected" : ""}`}
              aria-label={`${value} ${value === 1 ? "star" : "stars"}`}
              aria-pressed={rating === value}
              onClick={() => {
                setRating(value);
                setFormError("");
              }}
            >
              {rating >= value ? "★" : "☆"}
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        Review title
        <input
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setFormError("");
          }}
          maxLength="120"
          required
        />
      </label>
      <label>
        Review comment
        <textarea
          value={comment}
          onChange={(event) => {
            setComment(event.target.value);
            setFormError("");
          }}
          maxLength="2000"
          rows="5"
          required
        />
      </label>
      {formError && <p className="review-form-error" role="alert">{formError}</p>}
      <div className="review-form-actions">
        <button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            className="review-cancel-button"
            onClick={onCancel}
            disabled={isSaving}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default ReviewForm;
