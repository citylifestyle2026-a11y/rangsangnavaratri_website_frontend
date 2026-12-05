import customerApi from "../api/customerApi";
import { normalizeBlobError } from "../utilits/apiError";

export async function getMyCustomerTickets(params = {}, { signal } = {}) {
  const response = await customerApi.get("/customer/tickets", { params, signal });
  return response.data;
}

export async function cancelCustomerTicket(ticketId, details) {
  return customerApi.post(`/customer/tickets/${encodeURIComponent(ticketId)}/cancel`, details);
}

export async function downloadCustomerTicketPdf(ticketId) {
  try {
    return await customerApi.get(
      `/customer/tickets/${encodeURIComponent(ticketId)}/download`,
      { responseType: "blob" }
    );
  } catch (error) {
    throw await normalizeBlobError(error);
  }
}
