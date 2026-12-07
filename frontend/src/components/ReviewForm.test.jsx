import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ReviewForm from "./ReviewForm";

describe("ReviewForm", () => {
  afterEach(() => {
    cleanup();
  });

  it("requires a 1–5 star rating before submitting", async () => {
    const onSubmit = vi.fn();
    render(<ReviewForm onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Review title"), {
      target: { value: "Excellent" },
    });
    fireEvent.change(screen.getByLabelText("Review comment"), {
      target: { value: "A great trip." },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Submit review" }).closest("form"));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Select a rating from 1 to 5 stars.",
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("trims and submits valid review details", async () => {
    const onSubmit = vi.fn().mockResolvedValue({});
    render(<ReviewForm onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole("button", { name: "5 stars" }));
    fireEvent.change(screen.getByLabelText("Review title"), {
      target: { value: "  Excellent  " },
    });
    fireEvent.change(screen.getByLabelText("Review comment"), {
      target: { value: "  A great trip.  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit review" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        rating: 5,
        title: "Excellent",
        comment: "A great trip.",
      });
    });
  });

  it("prefills existing review data for editing", () => {
    render(
      <ReviewForm
        initialReview={{
          rating: 4,
          title: "A good trip",
          comment: "We enjoyed the tour.",
        }}
        onSubmit={vi.fn()}
        submitLabel="Save changes"
      />,
    );

    expect(screen.getByLabelText("Review title")).toHaveValue("A good trip");
    expect(screen.getByLabelText("Review comment"))
      .toHaveValue("We enjoyed the tour.");
    expect(screen.getByRole("button", { name: "4 stars" }))
      .toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Save changes" }))
      .toBeInTheDocument();
  });
});
