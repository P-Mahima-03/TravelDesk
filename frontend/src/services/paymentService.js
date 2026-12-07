import api from "./api";

function isPayment(data) {
  return data !== null && typeof data === "object" && !Array.isArray(data);
}

function getBookingPaymentsPath(bookingId) {
  return `/bookings/${encodeURIComponent(bookingId)}/payments`;
}

export async function getBookingPayments(bookingId) {
  const response = await api.get(getBookingPaymentsPath(bookingId));

  if (!Array.isArray(response.data)) {
    throw new Error("The server returned an invalid payment list.");
  }

  return response.data;
}

export async function getAllPayments() {
  const response = await api.get("/payments");

  if (!Array.isArray(response.data)) {
    throw new Error("The server returned an invalid payment list.");
  }

  return response.data;
}

export async function createPaymentAttempt(bookingId, paymentMethod) {
  const response = await api.post(getBookingPaymentsPath(bookingId), {
    paymentMethod,
  });

  if (!isPayment(response.data)) {
    throw new Error("The server returned an invalid payment.");
  }

  return response.data;
}

export async function markPaymentFailed(paymentId) {
  const response = await api.patch(
    `/payments/${encodeURIComponent(paymentId)}/status`,
    { status: "FAILED" },
  );

  if (!isPayment(response.data)) {
    throw new Error("The server returned an invalid payment.");
  }

  return response.data;
}
