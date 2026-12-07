import api from "./api";

function isTravellerResponse(data) {
  return data !== null && typeof data === "object" && !Array.isArray(data);
}

function getBookingTravellersPath(bookingId) {
  return `/bookings/${encodeURIComponent(bookingId)}/travellers`;
}

export async function getBookingTravellers(bookingId) {
  const response = await api.get(getBookingTravellersPath(bookingId));

  if (!Array.isArray(response.data)) {
    throw new Error("The server returned an invalid traveller list.");
  }

  return response.data;
}

export async function createBookingTraveller(bookingId, travellerData) {
  const response = await api.post(
    getBookingTravellersPath(bookingId),
    travellerData,
  );

  if (!isTravellerResponse(response.data)) {
    throw new Error("The server returned an invalid traveller.");
  }

  return response.data;
}

export async function updateBookingTraveller(
  bookingId,
  travellerId,
  travellerData,
) {
  const response = await api.put(
    `${getBookingTravellersPath(bookingId)}/${encodeURIComponent(travellerId)}`,
    travellerData,
  );

  if (!isTravellerResponse(response.data)) {
    throw new Error("The server returned an invalid traveller.");
  }

  return response.data;
}
