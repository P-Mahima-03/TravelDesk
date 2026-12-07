import api from "./api";

function isBookingResponse(data) {
  return data !== null && typeof data === "object" && !Array.isArray(data);
}

export async function getBookings() {
  const response = await api.get("/bookings");

  if (!Array.isArray(response.data)) {
    throw new Error("The server returned an invalid booking list.");
  }

  return response.data;
}

export async function createBooking(bookingData) {
  const response = await api.post("/bookings", bookingData);

  if (!isBookingResponse(response.data)) {
    throw new Error("The server returned an invalid booking.");
  }

  return response.data;
}

export async function cancelBooking(id) {
  const response = await api.post(`/bookings/${encodeURIComponent(id)}/cancel`);

  if (!isBookingResponse(response.data)) {
    throw new Error("The server returned an invalid booking.");
  }

  return response.data;
}
