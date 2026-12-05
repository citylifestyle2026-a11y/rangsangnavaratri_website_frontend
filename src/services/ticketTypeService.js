import api from "../api/axios";

const ticketPayload = (data) => {
  const form = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    form.append(key, key === "allowDates" ? JSON.stringify(value) : value);
  });
  return form;
};

// ================= CREATE TICKET TYPE =================
export const createTicketTypeApi = (data) => {
  return api.post("/ticket-type/create", ticketPayload(data));
};

// ================= GET ALL TICKET TYPES =================
export const getTicketTypeEventsApi = async () => {
  const response = await api.get("/ticket-type/events");
  return response.data;
};

export const getAllTicketTypesApi = async (eventId, params) => {
  const response = await api.get(
    `/ticket-type/get-all-ticket-types/${eventId}`,
    {
      params,
    }
  );

  return response.data;
};

// ================= UPDATE TICKET TYPE =================
export const updateTicketTypeApi = async (id, data) => {
  const response = await api.put(`/ticket-type/update/${id}`, ticketPayload(data));

  return response.data;
};

// ================= DELETE TICKET TYPE =================
export const deleteTicketTypeApi = async (id) => {
  const response = await api.delete(`/ticket-type/delete/${id}`);

  return response.data;
};