import api from "../api/axios";

// Expense and Income are the same shape of module (a list of tags + a list
// of entries that each belong to a tag), so both talk to the API through
// this one factory. Only the base path differs:
//   expenseService -> /expenses/...      incomeService -> /incomes/...
//
//   POST   {base}/tags/create        { name }
//   GET    {base}/tags/get-all
//   POST   {base}/create             { tag, name, amount, description }
//   GET    {base}/get-all            ?page&limit&search&tag&sortBy&sortOrder
//   PUT    {base}/:id/update
//   DELETE {base}/:id/delete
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
});
