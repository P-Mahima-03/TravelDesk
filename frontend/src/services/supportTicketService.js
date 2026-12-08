import api from "./api";

function isObject(data) {
  return data !== null && typeof data === "object" && !Array.isArray(data);
}

function validateObject(data, message) {
  if (!isObject(data)) throw new Error(message);
  return data;
}

function validatePage(data) {
  if (!isObject(data) || !Array.isArray(data.content)) {
    throw new Error("The server returned an invalid ticket list.");
  }
  return data;
}

export async function createSupportTicket(ticketData) {
  const response = await api.post("/support/tickets", ticketData);
  return validateObject(response.data, "Invalid ticket response.");
}

export async function getMySupportTickets(params = {}) {
  const response = await api.get("/support/tickets/my", { params });
  return validatePage(response.data);
}

export async function getAllSupportTickets(params = {}) {
  const response = await api.get("/support/tickets", { params });
  return validatePage(response.data);
}

export async function getSupportTicket(ticketId) {
  const response = await api.get(
    `/support/tickets/${encodeURIComponent(ticketId)}`
  );
  return validateObject(response.data, "Invalid ticket details.");
}

export async function addSupportTicketMessage(ticketId, message) {
  const response = await api.post(
    `/support/tickets/${encodeURIComponent(ticketId)}/messages`,
    { message }
  );
  return validateObject(response.data, "Invalid ticket message.");
}

export async function updateSupportTicketStatus(ticketId, status) {
  const response = await api.patch(
    `/support/tickets/${encodeURIComponent(ticketId)}/status`,
    { status }
  );
  return validateObject(response.data, "Invalid ticket status response.");
}
