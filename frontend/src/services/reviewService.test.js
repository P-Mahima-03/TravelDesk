import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import {
  createBookingReview,
  deleteReview,
  getApprovedReviews,
  getMyReviews,
  getReviewsForManagement,
  moderateReview,
  updateReview,
} from "./reviewService";

vi.mock("./api", () => ({
  default: {
    delete: vi.fn(),
    get: vi.fn(),
    patch: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

const review = {
  id: 8,
  bookingId: 41,
  rating: 5,
  title: "Wonderful trip",
  comment: "A memorable week.",
  status: "PENDING",
};

describe("reviewService", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("loads the current customer's reviews", async () => {
    api.get.mockResolvedValue({ data: [review] });

    await expect(getMyReviews()).resolves.toEqual([review]);
    expect(api.get).toHaveBeenCalledWith("/reviews/my");
  });

  it("creates and updates reviews using the review request fields", async () => {
    const request = { rating: 5, title: "Wonderful trip", comment: "A memorable week." };
    api.post.mockResolvedValue({ data: review });
    api.put.mockResolvedValue({ data: review });

    await expect(createBookingReview(41, request)).resolves.toEqual(review);
    await expect(updateReview(8, request)).resolves.toEqual(review);

    expect(api.post).toHaveBeenCalledWith("/bookings/41/reviews", request);
    expect(api.put).toHaveBeenCalledWith("/reviews/8", request);
  });

  it("filters public reviews and retrieves the management list", async () => {
    api.get.mockResolvedValue({ data: [review] });

    await expect(getApprovedReviews({ packageId: 12, rating: 4 }))
      .resolves.toEqual([review]);
    await expect(getReviewsForManagement()).resolves.toEqual([review]);

    expect(api.get).toHaveBeenNthCalledWith(1, "/reviews", {
      params: { packageId: 12, rating: 4 },
    });
    expect(api.get).toHaveBeenNthCalledWith(2, "/reviews/management");
  });

  it("moderates and deletes reviews using the existing endpoint contracts", async () => {
    api.patch.mockResolvedValue({ data: { ...review, status: "APPROVED" } });
    api.delete.mockResolvedValue({});

    await expect(moderateReview(8, "APPROVED"))
      .resolves.toEqual({ ...review, status: "APPROVED" });
    await expect(deleteReview(8)).resolves.toBeUndefined();

    expect(api.patch).toHaveBeenCalledWith("/reviews/8/moderation", {
      status: "APPROVED",
    });
    expect(api.delete).toHaveBeenCalledWith("/reviews/8");
  });

  it("rejects malformed review list responses", async () => {
    api.get.mockResolvedValue({ data: null });

    await expect(getMyReviews()).rejects.toThrow(
      "The server returned an invalid review list.",
    );
  });
});
