import api from "../api/axios";

// Expense and Income are the same shape of module (entries belong to an
// Event and a tag), so both talk to the API through
// this one factory. Only the base path differs:
//   expenseService -> /expenses/...      incomeService -> /incomes/...
//
//   POST   {base}/tags/create        { name }
//   GET    {base}/tags/get-all
//   POST   {base}/create             { eventId, tag, name, amount, description }
//   GET    {base}/get-all            ?page&limit&search&tag&eventId&sortBy&sortOrder
//   PUT    {base}/:id/update         { eventId?, tag?, name?, amount?, description? }
//   DELETE {base}/:id/delete
//
// Payments of one entry (an Expense entry is PAID in installments, an Income
// entry is RECEIVED in installments):
//   POST   {base}/:id/payments/create               { amount, paymentDate, mode, note }
//   GET    {base}/:id/payments/get-all              -> { data:[payment], entry:{...} }
//   DELETE {base}/:id/payments/:paymentId/delete
export const createLedgerService = (base) => ({
  createTag: async (data) => {
    const response = await api.post(`${base}/tags/create`, data);
    return response.data;
  },

  getAllTags: async () => {
    const response = await api.get(`${base}/tags/get-all`);
    return response.data;
  },

  createEntry: async (data) => {
    const response = await api.post(`${base}/create`, data);
    return response.data;
  },

  getAllEntries: async (params) => {
    const response = await api.get(`${base}/get-all`, { params });
    return response.data;
  },

  updateEntry: async (id, data) => {
    const response = await api.put(`${base}/${id}/update`, data);
    return response.data;
  },

  deleteEntry: async (id) => {
    const response = await api.delete(`${base}/${id}/delete`);
    return response.data;
  },

  addPayment: async (id, data) => {
    const response = await api.post(`${base}/${id}/payments/create`, data);
    return response.data;
  },

  getPayments: async (id) => {
    const response = await api.get(`${base}/${id}/payments/get-all`);
    return response.data;
  },

  deletePayment: async (id, paymentId) => {
    const response = await api.delete(`${base}/${id}/payments/${paymentId}/delete`);
    return response.data;
  },
});
