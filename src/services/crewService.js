import api from "../api/axios";

// Crew members
//   GET    /crew?page&limit&search&mobileNumber&eventId&crewCategoryId&fromDate&toDate
//            -> { data:[...], total, totalQuantity, page, limit, totalPages }
//   POST   /crew            { eventId, crewCategoryId, quantity, name, mobileNumber, email, description }
//   PUT    /crew/:id        same body
//   DELETE /crew/:id

export const getCrewApi = async (params = {}) => {
  const response = await api.get("/crew", { params });
  return response.data;
};

export const createCrewApi = async (payload) => {
  const response = await api.post("/crew", payload);
  return response.data;
};

export const updateCrewApi = async (id, payload) => {
  const response = await api.put(`/crew/${id}`, payload);
  return response.data;
};

export const deleteCrewApi = async (id) => {
  const response = await api.delete(`/crew/${id}`);
  return response.data;
};
