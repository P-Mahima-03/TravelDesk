import api from "./api";

function isReview(data) {
  return data !== null && typeof data === "object" && !Array.isArray(data);
}

function isReviewList(data) {
  return Array.isArray(data);
}

export async function getMyReviews() {
  const response = await api.get("/reviews/my");

  if (!isReviewList(response.data)) {
    throw new Error("The server returned an invalid review list.");
  }

  return response.data;
}

export async function createBookingReview(bookingId, reviewData) {
  const response = await api.post(
    `/bookings/${encodeURIComponent(bookingId)}/reviews`,
    reviewData,
  );

  if (!isReview(response.data)) {
    throw new Error("The server returned an invalid review.");
  }

  return response.data;
}

export async function updateReview(reviewId, reviewData) {
  const response = await api.put(
    `/reviews/${encodeURIComponent(reviewId)}`,
    reviewData,
  );

  if (!isReview(response.data)) {
    throw new Error("The server returned an invalid review.");
  }

  return response.data;
}

export async function getApprovedReviews({ packageId, rating } = {}) {
  const params = {};
  if (packageId != null) {
    params.packageId = packageId;
  }
  if (rating != null && rating !== "") {
    params.rating = rating;
  }

  const response = await api.get("/reviews", { params });

  if (!isReviewList(response.data)) {
    throw new Error("The server returned an invalid review list.");
  }

  return response.data;
}

export async function getReviewsForManagement() {
  const response = await api.get("/reviews/management");

  if (!isReviewList(response.data)) {
    throw new Error("The server returned an invalid review list.");
  }

  return response.data;
}

export async function moderateReview(reviewId, status) {
  const response = await api.patch(
    `/reviews/${encodeURIComponent(reviewId)}/moderation`,
    { status },
  );

  if (!isReview(response.data)) {
    throw new Error("The server returned an invalid review.");
  }

  return response.data;
}

export async function deleteReview(reviewId) {
  await api.delete(`/reviews/${encodeURIComponent(reviewId)}`);
}
