
import {
  cleanup,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { getBookings } from "../services/bookingService";
import { getAllPayments } from "../services/paymentService";
import { getCurrentUser } from "../services/packageService";
import AdminDashboard from "./AdminDashboard";

vi.mock("../services/bookingService", () => ({
  getBookings: vi.fn(),
}));

vi.mock("../services/paymentService", () => ({
  getAllPayments: vi.fn(),
}));

vi.mock("../services/packageService", () => ({
  getCurrentUser: vi.fn(),
}));

function renderDashboard() {
  return render(
    <MemoryRouter>
      <AdminDashboard />
    </MemoryRouter>,
  );
}

describe("AdminDashboard", () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("denies dashboard access to non-admin users", async () => {
    getCurrentUser.mockResolvedValue({ role: "CUSTOMER" });

    renderDashboard();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Access denied. Admin privileges required.",
    );
    expect(getBookings).not.toHaveBeenCalled();
    expect(getAllPayments).not.toHaveBeenCalled();
  });

  it("displays booking and successful payment analytics", async () => {
    getCurrentUser.mockResolvedValue({ role: "ADMIN" });

    getBookings.mockResolvedValue([
      {
        id: 1,
        bookingReference: "TD-1001",
        customerName: "Mahima",
        packageTitle: "Bali Escape",
        travelDate: "2027-01-15",
        totalAmount: 500,
        numberOfTravellers: 2,
        status: "CONFIRMED",
        createdAt: "2026-12-07T10:00:00",
      },
      {
        id: 2,
        bookingReference: "TD-1002",
        customerName: "Rahul",
        packageTitle: "Swiss Adventure",
        travelDate: "2027-02-10",
        totalAmount: 300,
        numberOfTravellers: 3,
        status: "PENDING",
        createdAt: "2026-12-06T10:00:00",
      },
    ]);

    getAllPayments.mockResolvedValue([
      {
        id: 1,
        amount: 120,
        currency: "USD",
        paymentStatus: "SUCCESS",
      },
      {
        id: 2,
        amount: 80,
        currency: "USD",
        paymentStatus: "FAILED",
      },
      {
        id: 3,
        amount: 50,
        currency: "EUR",
        paymentStatus: "SUCCESS",
      },
    ]);

    renderDashboard();

    expect(
      await screen.findByRole("heading", { name: "Dashboard" }),
    ).toBeInTheDocument();

    expect(screen.getByText("TD-1001")).toBeInTheDocument();
    expect(screen.getByText("TD-1002")).toBeInTheDocument();
    expect(screen.getByText("Mahima")).toBeInTheDocument();
    expect(screen.getByText("Bali Escape")).toBeInTheDocument();

    expect(screen.getByText("Payment revenue")).toBeInTheDocument();
    expect(screen.getByText("Successful payments")).toBeInTheDocument();
    expect(screen.getAllByText("CONFIRMED")).toHaveLength(2);
expect(screen.getAllByText("PENDING")).toHaveLength(2);
    expect(getBookings).toHaveBeenCalledTimes(1);
    expect(getAllPayments).toHaveBeenCalledTimes(1);
  });

  it("displays empty states when no bookings or payments exist", async () => {
    getCurrentUser.mockResolvedValue({ role: "ADMIN" });
    getBookings.mockResolvedValue([]);
    getAllPayments.mockResolvedValue([]);

    renderDashboard();

    expect(
      await screen.findByText("No bookings available yet."),
    ).toBeInTheDocument();
    expect(screen.getByText("Total bookings")).toBeInTheDocument();
  });
});
