import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getBookings } from "../services/bookingService";
import { getCurrentUser } from "../services/packageService";
import {
  deleteReview,
  getReviewsForManagement,
  moderateReview,
} from "../services/reviewService";
import { MemoryRouter } from "react-router-dom";
import AdminReviewManagement from "./AdminReviewManagement";

vi.mock("../services/bookingService", () => ({
  getBookings: vi.fn(),
}));

vi.mock("../services/packageService", () => ({
  getCurrentUser: vi.fn(),
}));

vi.mock("../services/reviewService", () => ({
  deleteReview: vi.fn(),
  getReviewsForManagement: vi.fn(),
  moderateReview: vi.fn(),
}));

const review = {
  id: 8,
  bookingId: 41,
  customerId: 6,
  packageId: 12,
  packageTitle: "Coastal Escape",
  rating: 5,
  title: "Wonderful trip",
  comment: "A memorable week.",
  status: "PENDING",
  createdAt: "2025-03-10T12:00:00",
};

const booking = {
  id: 41,
  bookingReference: "TD-ABC123",
  customerId: 6,
  customerName: "Taylor Traveler",
  destinationName: "Amalfi Coast",
};

function renderManagement() {
  return render(
    <MemoryRouter>
      <AdminReviewManagement />
    </MemoryRouter>,
  );
}

describe("AdminReviewManagement", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.resetAllMocks();
  });

  function mockAdmin(reviews = [review]) {
    getCurrentUser.mockResolvedValue({ role: "ADMIN" });
    getReviewsForManagement.mockResolvedValue(reviews);
    getBookings.mockResolvedValue([booking]);
  }

  it("shows loading state before moderation data arrives", () => {
    getCurrentUser.mockReturnValue(new Promise(() => {}));
    renderManagement();

    expect(screen.getByRole("status")).toHaveTextContent("Loading reviews...");
  });

  it("shows review details and approves pending reviews", async () => {
    mockAdmin();
    moderateReview.mockResolvedValue({ ...review, status: "APPROVED" });
    renderManagement();

    expect(await screen.findByText(/Taylor Traveler/)).toBeInTheDocument();
    expect(screen.getByText("A memorable week.")).toBeInTheDocument();
    expect(screen.getByText("PENDING")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));

    await waitFor(() => {
      expect(moderateReview).toHaveBeenCalledWith(8, "APPROVED");
    });
    expect(await screen.findByText("APPROVED")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Review approved.");
  });

  it("requires confirmation before deleting a review", async () => {
    mockAdmin();
    deleteReview.mockResolvedValue(undefined);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    renderManagement();

    await screen.findByText("Wonderful trip");
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(confirm).toHaveBeenCalledWith(
      'Delete the review "Wonderful trip"? This action cannot be undone.',
    );
    await waitFor(() => {
      expect(deleteReview).toHaveBeenCalledWith(8);
    });
    expect(screen.getByText("There are no reviews to moderate."))
      .toBeInTheDocument();
  });

  it("denies moderation UI to non-admin roles", async () => {
    getCurrentUser.mockResolvedValue({ role: "TRAVEL_AGENT" });
    renderManagement();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Review moderation is available to administrators only.",
    );
    expect(getReviewsForManagement).not.toHaveBeenCalled();
  });

  it("shows loading errors with retry and an empty state", async () => {
    getCurrentUser.mockResolvedValue({ role: "ADMIN" });
    getReviewsForManagement
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce([]);
    getBookings.mockResolvedValue([booking]);
    renderManagement();

    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("There are no reviews to moderate."))
      .toBeInTheDocument();
  });
});
