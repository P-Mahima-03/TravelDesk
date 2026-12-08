import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { cancelBooking, createBooking, getBookings } from "../services/bookingService";
import { getCurrentUser, getPackage, getPackages } from "../services/packageService";
import { getBookingTravellers } from "../services/travellerService";
import { getItineraryEntries } from "../services/itineraryService";
import { getBookingPayments } from "../services/paymentService";
import { getMyReviews } from "../services/reviewService";
import Bookings from "./Bookings";

vi.mock("../services/bookingService", () => ({
  cancelBooking: vi.fn(),
  createBooking: vi.fn(),
  getBookings: vi.fn(),
}));

vi.mock("../services/packageService", () => ({
  getPackage: vi.fn(),
  getCurrentUser: vi.fn(),
  getPackages: vi.fn(),
}));

vi.mock("../services/itineraryService", () => ({
  createItineraryEntry: vi.fn(),
  deleteItineraryEntry: vi.fn(),
  getItineraryEntries: vi.fn(),
  updateItineraryEntry: vi.fn(),
}));

vi.mock("../services/paymentService", () => ({
  createPaymentAttempt: vi.fn(),
  getAllPayments: vi.fn(),
  getBookingPayments: vi.fn(),
  markPaymentFailed: vi.fn(),
}));

vi.mock("../services/travellerService", () => ({
  createBookingTraveller: vi.fn(),
  getBookingTravellers: vi.fn(),
  updateBookingTraveller: vi.fn(),
}));

vi.mock("../services/reviewService", () => ({
  createBookingReview: vi.fn(),
  getMyReviews: vi.fn(),
  updateReview: vi.fn(),
}));

const travelPackage = {
  id: 9,
  destinationName: "Kyoto",
  title: "Temple Walk",
  basePrice: 250,
  maxCapacity: 8,
  isActive: true,
};

const booking = {
  id: 41,
  bookingReference: "TD-ABC123",
  packageId: 9,
  packageTitle: "Temple Walk",
  destinationName: "Kyoto",
  travelDate: "2027-05-21",
  numberOfTravellers: 2,
  totalAmount: 500,
  status: "PENDING",
};

function renderBookings(initialEntry = "/bookings") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/bookings" element={<Bookings />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Bookings", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  function mockCustomer(bookings = []) {
    getCurrentUser.mockResolvedValue({ role: "CUSTOMER" });
    getBookings.mockResolvedValue(bookings);
    getPackages.mockResolvedValue([travelPackage]);
    getBookingTravellers.mockResolvedValue([]);
    getMyReviews.mockResolvedValue([]);
  }

  it("shows loading state while the booking data is being fetched", () => {
    getCurrentUser.mockReturnValue(new Promise(() => {}));
    renderBookings();

    expect(screen.getByRole("status")).toHaveTextContent("Loading bookings...");
  });

  it("displays booking details and allows cancelling an eligible booking", async () => {
    mockCustomer([booking]);
    cancelBooking.mockResolvedValue({ ...booking, status: "CANCELLED" });
    renderBookings();

    expect(await screen.findByText("TD-ABC123")).toBeInTheDocument();
    expect(screen.getByText("Temple Walk")).toBeInTheDocument();
    expect(screen.getByText(
      new Intl.DateTimeFormat(undefined, { dateStyle: "medium" })
        .format(new Date("2027-05-21T00:00:00")),
    )).toBeInTheDocument();
    expect(screen.getByText("2", { selector: "td" })).toBeInTheDocument();
    expect(screen.getByText("$500.00")).toBeInTheDocument();
    expect(screen.getByText("PENDING")).toBeInTheDocument();
    expect(await screen.findByText("0 of 2 traveller details"))
      .toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel booking" }));

    await waitFor(() => {
      expect(cancelBooking).toHaveBeenCalledWith(41);
    });
    expect(await screen.findByText("CANCELLED")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Booking TD-ABC123 was cancelled.",
    );
    expect(screen.queryByRole("button", { name: "Cancel booking" }))
      .not.toBeInTheDocument();
  });

  it("creates a booking for the selected package and updates the list", async () => {
    mockCustomer();
    createBooking.mockResolvedValue(booking);
    renderBookings("/bookings?packageId=9");

    await screen.findByRole("heading", { name: "Your reservations" });
    expect(screen.getByLabelText("Travel package")).toHaveValue("9");
    fireEvent.change(screen.getByLabelText("Travel date"), {
      target: { value: "2027-05-21" },
    });
    fireEvent.change(screen.getByLabelText("Number of travellers"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Book package" }));

    await waitFor(() => {
      expect(createBooking).toHaveBeenCalledWith({
        packageId: 9,
        travelDate: "2027-05-21",
        numberOfTravellers: 2,
      });
    });
    expect(await screen.findByText("TD-ABC123")).toBeInTheDocument();
    expect(screen.getByText("Your booking has been created."))
      .toBeInTheDocument();
  });

  it("shows an empty state when the customer has no bookings", async () => {
    mockCustomer();
    renderBookings();

    expect(await screen.findByText(
      "You have no bookings yet. Choose a package above to get started.",
    )).toBeInTheDocument();
  });

  it("shows an error and retries the booking request", async () => {
    getCurrentUser.mockResolvedValue({ role: "CUSTOMER" });
    getBookings
      .mockRejectedValueOnce(new Error("Service unavailable"))
      .mockResolvedValueOnce([]);
    getPackages.mockResolvedValue([travelPackage]);
    renderBookings();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Service unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText(
      "You have no bookings yet. Choose a package above to get started.",
    )).toBeInTheDocument();
    expect(getBookings).toHaveBeenCalledTimes(2);
  });

  it("shows all bookings read-only for managers", async () => {
    getCurrentUser.mockResolvedValue({ role: "TRAVEL_AGENT" });
    getBookings.mockResolvedValue([booking]);
    getBookingTravellers.mockResolvedValue([]);
    getItineraryEntries.mockResolvedValue([]);
    getBookingPayments.mockResolvedValue([]);
    getPackage.mockResolvedValue({ durationDays: 5 });
    renderBookings();

    expect(await screen.findByText("TD-ABC123")).toBeInTheDocument();
    expect(await screen.findByText("0 of 2 traveller details"))
      .toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "All reservations" }))
      .toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel booking" }))
      .not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Book a travel package" }))
      .not.toBeInTheDocument();
    expect(getPackages).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", {
      name: "Manage traveller details",
    }));
    expect(await screen.findByRole("button", { name: "Add traveller" }))
      .toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Manage itinerary" }));
    expect(await screen.findByRole("button", { name: "Add itinerary entry" }))
      .toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Manage payments" }));
    expect(await screen.findByText("No payment records for this booking."))
      .toBeInTheDocument();
  });
});
