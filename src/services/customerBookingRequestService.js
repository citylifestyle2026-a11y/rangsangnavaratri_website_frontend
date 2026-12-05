import api from "../api/axios";
import customerApi from "../api/customerApi";
import { normalizeBlobError } from "../utilits/apiError";

const bookingStatuses = {
  requested: "Pending", pending: "Pending", approved: "Approved",
  transfer: "Transfer", transferred: "Transfer", cancel: "Cancel", cancelled: "Cancel",
};

export const normalizeBookingRequestStatus = status =>
  bookingStatuses[String(status || "").trim().toLowerCase()] || status;

const unwrapBookingList = (payload) => {
  const body = payload?.data && !Array.isArray(payload.data) ? payload.data : payload;
  const items = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(body?.bookings)
      ? body.bookings
      : Array.isArray(body?.results)
        ? body.results
        : Array.isArray(body?.bookingRequests)
          ? body.bookingRequests
        : Array.isArray(body?.items)
          ? body.items
          : Array.isArray(body)
            ? body
            : [];
  const pagination = body?.pagination || payload?.pagination || {};
  const total = Number(pagination.total ?? body?.total ?? payload?.total ?? items.length) || 0;
  return {
    items,
    total,
    page: Number(pagination.page ?? body?.page ?? 1) || 1,
    totalPages: Number(pagination.totalPages ?? body?.totalPages ?? 1) || 1,
    counts: body?.counts || body?.statusCounts || payload?.counts || {},
    ticketTypes: body?.filterOptions?.ticketTypes || body?.ticketTypes || payload?.ticketTypes || [],
    quantities: body?.filterOptions?.quantities || body?.quantities || payload?.quantities || [],
  };
};

export async function getCustomerBookingRequests(params = {}, { signal } = {}) {
  const response = await api.get("/admin/booking-requests", { params, signal });
  return unwrapBookingList(response.data);
}

export async function getCustomerDocuments(id, { signal } = {}) {
  const response = await api.get(`/admin/booking-requests/${encodeURIComponent(id)}/documents`, { signal, preserveSessionOnUnauthorized: true });
  return response.data.data;
}

export async function manageBookingPerson(bookingId, ticketId, action, data) {
  const response = await api.post(`/admin/booking-requests/${encodeURIComponent(bookingId)}/tickets/${encodeURIComponent(ticketId)}/${action}`, data);
  return response.data;
}

export async function getMyCustomerBookingRequests({ signal } = {}) {
  const response = await customerApi.get("/customer/booking-requests", {
    params: { limit: "all" },
    signal,
  });
  return unwrapBookingList(response.data);
}

export async function updateCustomerBookingRequestStatus(id, status) {
  const response = await api.patch(`/admin/booking-requests/${encodeURIComponent(id)}/status`, { status });
  return response.data;
}

export async function exportCustomerBookingRequests(params = {}) {
  try {
    return await api.get("/admin/booking-requests/export", { params, responseType: "blob" });
  } catch (error) {
    throw await normalizeBlobError(error);
  }
}

export function normalizeCustomerBookingRequest(record) {
  const customer = record?.customer || record?.customerId || {};
  const event = record?.event || record?.eventId || {};
  const ticketType = record?.ticketType || record?.pass || record?.ticketTypeId || {};
  const status = normalizeBookingRequestStatus(record?.bookingStatus || record?.status || "Pending");
  const totalAmount = record?.totalAmount ?? record?.amount ?? record?.total ?? 0;

  return {
    ...record,
    _id: record?._id || record?.id,
    name: record?.customerName || record?.name || customer?.name || "-",
    whatsappNumber:
      record?.whatsappNumber || record?.customerWhatsAppNumber || record?.mobileNumber || customer?.whatsappNumber || customer?.mobileNumber || customer?.mobile || "-",
    eventName: record?.eventName || event?.title || event?.name || "-",
    ticketTypeName: record?.ticketTypeName || record?.passName || ticketType?.ticketName || ticketType?.name || "-",
    bookingReference: record?.bookingReference || record?.bookingId || record?.bookingNumber || "-",
    quantity: Number(record?.quantity) || 0,
    totalAmount: Number(totalAmount) || 0,
    bookingStatus: status,
  };
}

export const bookingRequestListResponse = unwrapBookingList;
