import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import { cancelBooking, createBooking, getBookings } from "./bookingService";

vi.mock("./api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe("bookingService", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("gets bookings through the shared API client", async () => {
    const bookings = [{ id: 3, bookingReference: "TD-ABC" }];
    api.get.mockResolvedValue({ data: bookings });

    await expect(getBookings()).resolves.toEqual(bookings);
    expect(api.get).toHaveBeenCalledWith("/bookings");
  });

  it("rejects a response that is not a booking list", async () => {
    api.get.mockResolvedValue({ data: { bookings: [] } });

    await expect(getBookings()).rejects.toThrow(
      "The server returned an invalid booking list.",
    );
  });

  it("creates a booking with the provided request", async () => {
    const request = {
      packageId: 7,
      travelDate: "2027-05-21",
      numberOfTravellers: 2,
    };
    const booking = { id: 3, bookingReference: "TD-ABC" };
    api.post.mockResolvedValue({ data: booking });

    await expect(createBooking(request)).resolves.toEqual(booking);
    expect(api.post).toHaveBeenCalledWith("/bookings", request);
  });

  it("cancels a booking through the customer cancellation endpoint", async () => {
    const booking = { id: 3, status: "CANCELLED" };
    api.post.mockResolvedValue({ data: booking });

    await expect(cancelBooking(3)).resolves.toEqual(booking);
    expect(api.post).toHaveBeenCalledWith("/bookings/3/cancel");
  });
});
