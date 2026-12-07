import { afterEach, describe, expect, it, vi } from "vitest";
import api from "./api";
import {
  createItineraryEntry,
  deleteItineraryEntry,
  getItineraryEntries,
  updateItineraryEntry,
} from "./itineraryService";

vi.mock("./api", () => ({
  default: {
    delete: vi.fn(),
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

describe("itineraryService", () => {
  afterEach(() => {
    vi.resetAllMocks();
  });

  it("gets itinerary entries using the booking-scoped endpoint", async () => {
    const entries = [{ id: 4, dayNumber: 1, activityTitle: "Museum" }];
    api.get.mockResolvedValue({ data: entries });

    await expect(getItineraryEntries(31)).resolves.toEqual(entries);
    expect(api.get).toHaveBeenCalledWith("/bookings/31/itinerary");
  });

  it("rejects a response that is not an itinerary array", async () => {
    api.get.mockResolvedValue({ data: { entries: [] } });

    await expect(getItineraryEntries(31)).rejects.toThrow(
      "The server returned an invalid itinerary.",
    );
  });

  it("creates an itinerary entry for a booking", async () => {
    const request = {
      dayNumber: 1,
      activityTitle: "Museum Visit",
      description: "See the exhibits",
      location: "Kyoto Museum",
      scheduledDate: "2027-05-10",
      startTime: "09:00",
      endTime: "10:30",
    };
    const entry = { id: 4, bookingId: 31, ...request };
    api.post.mockResolvedValue({ data: entry });

    await expect(createItineraryEntry(31, request)).resolves.toEqual(entry);
    expect(api.post).toHaveBeenCalledWith("/bookings/31/itinerary", request);
  });

  it("updates an itinerary entry using both scoped IDs", async () => {
    const request = {
      dayNumber: 2,
      activityTitle: "Updated Visit",
      description: null,
      location: null,
      scheduledDate: "2027-05-11",
      startTime: null,
      endTime: null,
    };
    const entry = { id: 4, bookingId: 31, ...request };
    api.put.mockResolvedValue({ data: entry });

    await expect(updateItineraryEntry(31, 4, request)).resolves.toEqual(entry);
    expect(api.put).toHaveBeenCalledWith(
      "/bookings/31/itinerary/4",
      request,
    );
  });

  it("deletes an itinerary entry through the booking-scoped endpoint", async () => {
    api.delete.mockResolvedValue({});

    await expect(deleteItineraryEntry(31, 4)).resolves.toBeUndefined();
    expect(api.delete).toHaveBeenCalledWith("/bookings/31/itinerary/4");
  });
});
