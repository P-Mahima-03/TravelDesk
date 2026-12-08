import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createPaymentAttempt,
  getBookingPayments,
  markPaymentFailed,
} from "../services/paymentService";
import PaymentManagement from "./PaymentManagement";

vi.mock("../services/paymentService", () => ({
  createPaymentAttempt: vi.fn(),
  getBookingPayments: vi.fn(),
  markPaymentFailed: vi.fn(),
}));

const booking = {
  id: 41,
  bookingReference: "TD-ABC123",
  status: "PENDING",
};

const pendingPayment = {
  id: 8,
  bookingId: 41,
  bookingReference: "TD-ABC123",
  amount: 500,
  currency: "USD",
  paymentMethod: "UPI",
  transactionReference: "TD-PAY-INTERNAL-8",
  paymentStatus: "PENDING",
  paidAt: null,
  createdAt: "2026-12-07T10:30:00",
};

function renderPayments(role = "CUSTOMER", paymentBooking = booking) {
  return render(<PaymentManagement booking={paymentBooking} role={role} />);
}

function openPayments() {
  fireEvent.click(screen.getByRole("button", { name: "Manage payments" }));
}

describe("PaymentManagement", () => {
  beforeEach(() => {
    getBookingPayments.mockResolvedValue([]);
    createPaymentAttempt.mockResolvedValue(pendingPayment);
    markPaymentFailed.mockResolvedValue({
      ...pendingPayment,
      paymentStatus: "FAILED",
    });
  });

  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it("shows loading state, the gateway limitation, and an empty state", async () => {
    renderPayments();
    openPayments();

    expect(screen.getByRole("status")).toHaveTextContent("Loading payments...");
    expect(screen.getByText(/not connected to a gateway/)).toBeInTheDocument();
    expect(await screen.findByText("No payment records for this booking."))
      .toBeInTheDocument();
    expect(getBookingPayments).toHaveBeenCalledWith(41);
  });

  it("lets a customer create only a pending record without simulating a charge", async () => {
    renderPayments();
    openPayments();
    await screen.findByText("No payment records for this booking.");
    fireEvent.change(screen.getByLabelText("Payment method"), {
      target: { value: "UPI" },
    });
    fireEvent.click(screen.getByRole("button", {
      name: "Create pending payment",
    }));

    await waitFor(() => {
      expect(createPaymentAttempt).toHaveBeenCalledWith(41, "UPI");
    });
    expect(await screen.findByText("TD-PAY-INTERNAL-8")).toBeInTheDocument();
    expect(screen.getByText("$500.00")).toBeInTheDocument();
    expect(screen.getByText("PENDING")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "No payment has been processed.",
    );
    expect(screen.queryByText("SUCCESS")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mark failed" }))
      .not.toBeInTheDocument();
  });

  it("displays payment history fields and lets managers fail eligible payments", async () => {
    getBookingPayments.mockResolvedValue([pendingPayment]);
    renderPayments("TRAVEL_AGENT");
    openPayments();

    expect(await screen.findByText("TD-PAY-INTERNAL-8")).toBeInTheDocument();
    expect(screen.getByText("$500.00")).toBeInTheDocument();
    expect(screen.getByText("UPI")).toBeInTheDocument();
    expect(screen.getByText("PENDING")).toBeInTheDocument();
    expect(screen.getByText(
      new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(pendingPayment.createdAt)),
    )).toBeInTheDocument();
    expect(screen.queryByRole("button", {
      name: "Create pending payment",
    })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mark failed" }));

    await waitFor(() => {
      expect(markPaymentFailed).toHaveBeenCalledWith(8);
    });
    expect(await screen.findByText("FAILED")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mark failed" }))
      .not.toBeInTheDocument();
  });

  it("shows an error and retries loading payment history", async () => {
    getBookingPayments
      .mockRejectedValueOnce(new Error("Payment service unavailable"))
      .mockResolvedValueOnce([]);
    renderPayments("ADMIN");
    openPayments();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Payment service unavailable",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("No payment records for this booking."))
      .toBeInTheDocument();
    expect(getBookingPayments).toHaveBeenCalledTimes(2);
  });

  it("does not allow attempts for cancelled bookings", async () => {
    renderPayments("CUSTOMER", { ...booking, status: "CANCELLED" });
    openPayments();
    await screen.findByText("No payment records for this booking.");

    expect(screen.queryByRole("button", {
      name: "Create pending payment",
    })).not.toBeInTheDocument();
  });
});
