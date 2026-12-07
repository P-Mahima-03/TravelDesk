import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createItineraryEntry,
  deleteItineraryEntry,
  getItineraryEntries,
  updateItineraryEntry,
} from "../services/itineraryService";
import { getPackage } from "../services/packageService";
import ItineraryManagement from "./ItineraryManagement";

vi.mock("../services/itineraryService", () => ({
  createItineraryEntry: vi.fn(),
  deleteItineraryEntry: vi.fn(),
  getItineraryEntries: vi.fn(),
  updateItineraryEntry: vi.fn(),
}));

vi.mock("../services/packageService", () => ({
  getPackage: vi.fn(),
}));

const booking = {
  id: 31,
  bookingReference: "TD-ABC123",
  packageId: 9,
  travelDate: "2027-05-21",
};

const dayOneEntry = {
  id: 1,
  bookingId: 31,
  dayNumber: 1,
  activityTitle: "Temple visit",
  description: "Visit the old temple",
  location: "Kyoto",
  scheduledDate: "2027-05-21",
  startTime: "09:00:00",
  endTime: "10:00:00",
};

const dayTwoEntry = {
  ...dayOneEntry,
  id: 2,
  dayNumber: 2,
  activityTitle: "Garden walk",
  scheduledDate: "2027-05-22",
  startTime: null,
  endTime: null,
};

function renderManagement(canManage = true) {
  return render(
    <ItineraryManagement booking={booking} canManage={canManage} />,
  );
}

async function openPanel() {
  fireEvent.click(screen.getByRole("button", { name: "Manage itinerary" }));
}

describe("ItineraryManagement", () => {
  beforeEach(() => {
    getPackage.mockResolvedValue({ durationDays: 3 });
    getItineraryEntries.mockResolvedValue([]);
    createItineraryEntry.mockResolvedValue(dayOneEntry);
    updateItineraryEntry.mockResolvedValue(dayOneEntry);
    deleteItineraryEntry.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("shows loading state, grouped entries, and itinerary details", async () => {
    getItineraryEntries.mockResolvedValue([dayTwoEntry, dayOneEntry]);
    renderManagement(false);
    await openPanel();

    expect(screen.getByRole("status")).toHaveTextContent("Loading itinerary...");
    expect(await screen.findByText("1 to 3")).toBeInTheDocument();

    const headings = screen.getAllByRole("heading", { level: 3 });
    expect(headings[0]).toHaveTextContent("Day 1");
    expect(headings[1]).toHaveTextContent("Day 2");
    expect(screen.getByText("Temple visit")).toBeInTheDocument();
    expect(screen.getAllByText("Visit the old temple")).toHaveLength(2);
    expect(screen.getAllByText("Kyoto")).toHaveLength(2);
    expect(screen.getByText("09:00 - 10:00")).toBeInTheDocument();
    expect(screen.getByText("Garden walk")).toBeInTheDocument();
    expect(screen.getByText("Not scheduled")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add itinerary entry" }))
      .not.toBeInTheDocument();
  });

  it("shows an empty state and retries a failed itinerary request", async () => {
    getItineraryEntries
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce([]);
    renderManagement();
    await openPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Service unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry itinerary" }));

    expect(await screen.findByText(
      "No itinerary entries have been added to this booking.",
    )).toBeInTheDocument();
    expect(getItineraryEntries).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Add itinerary entry" }))
      .toBeInTheDocument();
  });

  it("allows managers to add an entry with the selected day date", async () => {
    getItineraryEntries.mockResolvedValue([]);
    createItineraryEntry.mockResolvedValue({
      ...dayTwoEntry,
      activityTitle: "Garden walk",
      location: "Kyoto",
      startTime: "09:00:00",
      endTime: "10:00:00",
    });
    renderManagement();
    await openPanel();
    await screen.findByText("No itinerary entries have been added to this booking.");
    fireEvent.click(screen.getByRole("button", { name: "Add itinerary entry" }));

    fireEvent.change(screen.getByLabelText(/Day number/), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText("Activity title"), {
      target: { value: "Garden walk" },
    });
    fireEvent.change(screen.getByLabelText("Location (optional)"), {
      target: { value: "Kyoto" },
    });
    fireEvent.change(screen.getByLabelText("Start time (optional)"), {
      target: { value: "09:00" },
    });
    fireEvent.change(screen.getByLabelText("End time (optional)"), {
      target: { value: "10:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save entry" }));

    await waitFor(() => {
      expect(createItineraryEntry).toHaveBeenCalledWith(31, {
        dayNumber: 2,
        activityTitle: "Garden walk",
        description: null,
        location: "Kyoto",
        scheduledDate: "2027-05-22",
        startTime: "09:00",
        endTime: "10:00",
      });
    });
    expect(await screen.findByRole("status"))
      .toHaveTextContent("Itinerary entry added.");
    expect(screen.getByText("Garden walk")).toBeInTheDocument();
  });

  it("validates the scheduled date and the paired increasing time range", async () => {
    renderManagement();
    await openPanel();
    await screen.findByText("No itinerary entries have been added to this booking.");
    fireEvent.click(screen.getByRole("button", { name: "Add itinerary entry" }));
    fireEvent.change(screen.getByLabelText("Activity title"), {
      target: { value: "Tea ceremony" },
    });
    fireEvent.change(screen.getByLabelText("Scheduled date"), {
      target: { value: "2027-05-22" },
    });

    const form = screen.getByRole("button", { name: "Save entry" }).closest("form");
    fireEvent.submit(form);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Scheduled date must match the selected itinerary day.",
    );
    expect(createItineraryEntry).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Day number/), {
      target: { value: "4" },
    });
    fireEvent.submit(form);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Day number must be between 1 and 3.",
    );

    fireEvent.change(screen.getByLabelText(/Day number/), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("Start time (optional)"), {
      target: { value: "10:00" },
    });
    fireEvent.submit(form);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Provide both a start time and end time.",
    );

    fireEvent.change(screen.getByLabelText("Scheduled date"), {
      target: { value: "2027-05-21" },
    });
    fireEvent.change(screen.getByLabelText("End time (optional)"), {
      target: { value: "09:00" },
    });
    fireEvent.submit(form);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "End time must be later than start time.",
    );
    expect(createItineraryEntry).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Activity title"), {
      target: { value: "  " },
    });
    fireEvent.submit(form);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Activity title is required.",
    );
  });

  it("allows managers to edit and delete itinerary entries", async () => {
    getItineraryEntries.mockResolvedValue([dayOneEntry]);
    updateItineraryEntry.mockResolvedValue({
      ...dayOneEntry,
      activityTitle: "Updated temple visit",
    });
    renderManagement();
    await openPanel();
    await screen.findByText("Temple visit");

    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.change(screen.getByLabelText("Activity title"), {
      target: { value: "Updated temple visit" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(updateItineraryEntry).toHaveBeenCalledWith(31, 1, {
        dayNumber: 1,
        activityTitle: "Updated temple visit",
        description: "Visit the old temple",
        location: "Kyoto",
        scheduledDate: "2027-05-21",
        startTime: "09:00",
        endTime: "10:00",
      });
    });
    expect(await screen.findByText("Updated temple visit")).toBeInTheDocument();

    const entry = screen.getByRole("article");
    fireEvent.click(within(entry).getByRole("button", { name: "Delete" }));

    await waitFor(() => {
      expect(deleteItineraryEntry).toHaveBeenCalledWith(31, 1);
    });
    expect(await screen.findByText(
      "No itinerary entries have been added to this booking.",
    )).toBeInTheDocument();
  });

  it("shows package duration errors and retries loading package details", async () => {
    getPackage
      .mockRejectedValueOnce(new Error("Package service unavailable"))
      .mockResolvedValueOnce({ durationDays: 2 });
    renderManagement();
    await openPanel();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Package service unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry duration" }));

    expect(await screen.findByText("1 to 2")).toBeInTheDocument();
    expect(getPackage).toHaveBeenCalledTimes(2);
  });
});
