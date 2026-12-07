import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getApprovedReviews } from "../services/reviewService";
import ApprovedReviewList from "./ApprovedReviewList";

vi.mock("../services/reviewService", () => ({
  getApprovedReviews: vi.fn(),
}));

const approvedReview = {
  id: 13,
  packageId: 12,
  packageTitle: "Coastal Escape",
  destinationName: "Amalfi Coast",
  rating: 5,
  title: "A perfect getaway",
  comment: "Every day was wonderful.",
  createdAt: "2025-03-10T12:00:00",
};

describe("ApprovedReviewList", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("shows loading and displays approved review details", async () => {
    getApprovedReviews.mockResolvedValue([approvedReview]);
    render(<ApprovedReviewList packageId={12} />);

    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading approved reviews...",
    );
    expect(await screen.findByRole("heading", { name: "A perfect getaway" }))
      .toBeInTheDocument();
    expect(screen.getByText("Every day was wonderful.")).toBeInTheDocument();
    expect(screen.getByText(/Coastal Escape · Amalfi Coast/)).toBeInTheDocument();
    expect(getApprovedReviews).toHaveBeenCalledWith({
      packageId: 12,
      rating: "",
    });
  });

  it("filters the package review list by rating", async () => {
    getApprovedReviews.mockResolvedValue([approvedReview]);
    render(<ApprovedReviewList packageId={12} />);

    await screen.findByRole("heading", { name: "A perfect getaway" });
    fireEvent.change(screen.getByLabelText("Filter approved reviews by rating"), {
      target: { value: "4" },
    });

    await waitFor(() => {
      expect(getApprovedReviews).toHaveBeenLastCalledWith({
        packageId: 12,
        rating: "4",
      });
    });
  });

  it("shows an empty state and retries a failed request", async () => {
    getApprovedReviews
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce([]);
    render(<ApprovedReviewList packageId={12} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Service unavailable");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText(
      "No approved reviews match this package and rating.",
    )).toBeInTheDocument();
    expect(getApprovedReviews).toHaveBeenCalledTimes(2);
  });
});
