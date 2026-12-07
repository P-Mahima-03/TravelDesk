import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createBookingReview,
  getMyReviews,
  updateReview,
} from "../services/reviewService";
import CustomerReviewManagement from "./CustomerReviewManagement";

vi.mock("../services/reviewService", () => ({
  createBookingReview: vi.fn(),
  getMyReviews: vi.fn(),
  updateReview: vi.fn(),
}));

const booking = {
  id: 41,
  bookingReference: "TD-ABC123",
  packageId: 9,
  packageTitle: "Temple Walk",
  destinationName: "Kyoto",
  travelDate: "2024-05-21",
  numberOfTravellers: 2,
  status: "COMPLETED",
};

const travelPackage = { id: 9, durationDays: 6 };

function renderReviews(bookings = [booking], packages = [travelPackage]) {
  return render(
    <CustomerReviewManagement bookings={bookings} packages={packages} />,
  );
}

describe("CustomerReviewManagement", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("shows loading state before the customer's reviews arrive", () => {
    getMyReviews.mockReturnValue(new Promise(() => {}));
    renderReviews();

    expect(screen.getByRole("status")).toHaveTextContent("Loading your reviews...");
  });

  it("lets a customer submit a review for a completed trip", async () => {
    getMyReviews.mockResolvedValue([]);
    createBookingReview.mockResolvedValue({
      id: 8,
      bookingId: 41,
      rating: 5,
      title: "Wonderful trip",
      comment: "A memorable week.",
      status: "PENDING",
      createdAt: "2024-06-01T10:00:00",
    });
    renderReviews();

    fireEvent.click(await screen.findByRole("button", { name: "Write a review" }));
    fireEvent.click(screen.getByRole("button", { name: "5 stars" }));
    fireEvent.change(screen.getByLabelText("Review title"), {
      target: { value: "Wonderful trip" },
    });
    fireEvent.change(screen.getByLabelText("Review comment"), {
      target: { value: "A memorable week." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit review" }));

    await waitFor(() => {
      expect(createBookingReview).toHaveBeenCalledWith(41, {
        rating: 5,
        title: "Wonderful trip",
        comment: "A memorable week.",
      });
    });
    expect(await screen.findByText("PENDING")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Your review was submitted and is awaiting moderation.",
    );
  });

  it("shows status and allows editing an existing review", async () => {
    const existingReview = {
      id: 8,
      bookingId: 41,
      rating: 4,
      title: "A good trip",
      comment: "We enjoyed the tour.",
      status: "REJECTED",
      createdAt: "2024-06-01T10:00:00",
    };
    getMyReviews.mockResolvedValue([existingReview]);
    updateReview.mockResolvedValue({ ...existingReview, status: "PENDING" });
    renderReviews();

    expect(await screen.findByText("REJECTED")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Edit review" }));
    fireEvent.change(screen.getByLabelText("Review title"), {
      target: { value: "Updated title" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateReview).toHaveBeenCalledWith(8, {
        rating: 4,
        title: "Updated title",
        comment: "We enjoyed the tour.",
      });
    });
    expect(await screen.findByText("PENDING")).toBeInTheDocument();
    expect(screen.getByText("Your review was updated and will be moderated again."))
      .toBeInTheDocument();
  });

  it("shows loading errors with a retry action", async () => {
    getMyReviews
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce([]);
    renderReviews();

    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByRole("button", { name: "Write a review" }))
      .toBeInTheDocument();
    expect(getMyReviews).toHaveBeenCalledTimes(2);
  });

  it("does not allow a new review when package duration is unavailable", async () => {
    getMyReviews.mockResolvedValue([]);
    renderReviews([booking], []);

    expect(await screen.findByText(
      "Review eligibility cannot be verified because active package details are unavailable.",
    )).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Write a review" }))
      .not.toBeInTheDocument();
  });
});
