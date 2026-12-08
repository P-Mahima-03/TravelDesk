import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import {
  createBookingTraveller,
  getBookingTravellers,
  updateBookingTraveller,
} from "./travellerService";

vi.mock("./api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

describe("travellerService", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("gets travellers for a booking through the shared API client", async () => {
    const travellers = [{ id: 8, fullName: "Taylor Jordan" }];
    api.get.mockResolvedValue({ data: travellers });

    await expect(getBookingTravellers(31)).resolves.toEqual(travellers);
    expect(api.get).toHaveBeenCalledWith("/bookings/31/travellers");
  });

  it("rejects a response that is not a traveller list", async () => {
    api.get.mockResolvedValue({ data: { travellers: [] } });

    await expect(getBookingTravellers(31)).rejects.toThrow(
      "The server returned an invalid traveller list.",
    );
  });

  it("creates a traveller using the booking-scoped endpoint", async () => {
    const request = {
      fullName: "Taylor Jordan",
      dateOfBirth: "1990-05-10",
      gender: "OTHER",
      passportNumber: null,
    };
    const traveller = { id: 8, bookingId: 31, ...request };
    api.post.mockResolvedValue({ data: traveller });

    await expect(createBookingTraveller(31, request)).resolves.toEqual(traveller);
    expect(api.post).toHaveBeenCalledWith("/bookings/31/travellers", request);
  });

  it("updates a traveller using both booking and traveller IDs", async () => {
    const request = {
      fullName: "Morgan Riley",
      dateOfBirth: "1992-03-11",
      gender: "FEMALE",
      passportNumber: "P7654321",
    };
    const traveller = { id: 8, bookingId: 31, ...request };
    api.put.mockResolvedValue({ data: traveller });

    await expect(updateBookingTraveller(31, 8, request))
      .resolves.toEqual(traveller);
    expect(api.put).toHaveBeenCalledWith(
      "/bookings/31/travellers/8",
      request,
    );
  });
});
