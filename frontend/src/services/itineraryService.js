import api from "./api";

function isItineraryEntry(data) {
  return data !== null && typeof data === "object" && !Array.isArray(data);
}

function getItineraryPath(bookingId) {
  return `/bookings/${encodeURIComponent(bookingId)}/itinerary`;
}

export async function getItineraryEntries(bookingId) {
  const response = await api.get(getItineraryPath(bookingId));

  if (!Array.isArray(response.data)) {
    throw new Error("The server returned an invalid itinerary.");
  }

  return response.data;
}

export async function createItineraryEntry(bookingId, entryData) {
  const response = await api.post(getItineraryPath(bookingId), entryData);

  if (!isItineraryEntry(response.data)) {
    throw new Error("The server returned an invalid itinerary entry.");
  }

  return response.data;
}

export async function updateItineraryEntry(bookingId, entryId, entryData) {
  const response = await api.put(
    `${getItineraryPath(bookingId)}/${encodeURIComponent(entryId)}`,
    entryData,
  );

  if (!isItineraryEntry(response.data)) {
    throw new Error("The server returned an invalid itinerary entry.");
  }

  return response.data;
}

export async function deleteItineraryEntry(bookingId, entryId) {
  await api.delete(
    `${getItineraryPath(bookingId)}/${encodeURIComponent(entryId)}`,
  );
}
