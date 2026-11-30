import api from "../api/axios";

// Crew categories
//   GET    /crew-categories?page&limit&search -> { categories:[{_id,name,description,crewCount,createdAt}], total, page, limit, totalPages }
//   POST   /crew-categories        { name, description }
//   PUT    /crew-categories/:id    { name, description }
//   DELETE /crew-categories/:id

export const getCrewCategoriesApi = async (params = {}) => {
  const response = await api.get("/crew-categories", { params });
  return response.data;
};

export const createCrewCategoryApi = async (payload) => {
  const response = await api.post("/crew-categories", payload);
  return response.data;
};

export const updateCrewCategoryApi = async (id, payload) => {
  const response = await api.put(`/crew-categories/${id}`, payload);
  return response.data;
};

export const deleteCrewCategoryApi = async (id) => {
  const response = await api.delete(`/crew-categories/${id}`);
  return response.data;
};
