import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import {
  createPaymentAttempt,
  getAllPayments,
  getBookingPayments,
  markPaymentFailed,
} from "./paymentService";

vi.mock("./api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

describe("paymentService", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("gets payment history through the booking-scoped endpoint", async () => {
    const payments = [{ id: 8, paymentStatus: "PENDING" }];
    api.get.mockResolvedValue({ data: payments });

    await expect(getBookingPayments(31)).resolves.toEqual(payments);
    expect(api.get).toHaveBeenCalledWith("/bookings/31/payments");
  });

  it("gets all payments through the manager endpoint", async () => {
    const payments = [{ id: 8, bookingId: 31 }];
    api.get.mockResolvedValue({ data: payments });

    await expect(getAllPayments()).resolves.toEqual(payments);
    expect(api.get).toHaveBeenCalledWith("/payments");
  });

  it("rejects responses that are not payment lists", async () => {
    api.get.mockResolvedValue({ data: { payments: [] } });

    await expect(getBookingPayments(31)).rejects.toThrow(
      "The server returned an invalid payment list.",
    );
  });

  it("creates a payment attempt with only the selected payment method", async () => {
    const payment = {
      id: 8,
      bookingId: 31,
      amount: 500,
      currency: "USD",
      paymentMethod: "UPI",
      transactionReference: "TD-PAY-REFERENCE",
      paymentStatus: "PENDING",
    };
    api.post.mockResolvedValue({ data: payment });

    await expect(createPaymentAttempt(31, "UPI")).resolves.toEqual(payment);
    expect(api.post).toHaveBeenCalledWith(
      "/bookings/31/payments",
      { paymentMethod: "UPI" },
    );
  });

  it("marks a payment failed using the manager status endpoint", async () => {
    const payment = { id: 8, paymentStatus: "FAILED" };
    api.patch.mockResolvedValue({ data: payment });

    await expect(markPaymentFailed(8)).resolves.toEqual(payment);
    expect(api.patch).toHaveBeenCalledWith(
      "/payments/8/status",
      { status: "FAILED" },
    );
  });

  it("rejects malformed create and status update responses", async () => {
    api.post.mockResolvedValue({ data: null });
    api.patch.mockResolvedValue({ data: [] });

    await expect(createPaymentAttempt(31, "CARD")).rejects.toThrow(
      "The server returned an invalid payment.",
    );
    await expect(markPaymentFailed(8)).rejects.toThrow(
      "The server returned an invalid payment.",
    );
  });
});
