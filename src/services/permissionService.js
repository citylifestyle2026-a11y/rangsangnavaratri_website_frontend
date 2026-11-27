import api from "../api/axios";

// ================= PERMISSIONS =================
// Contract (implemented by the backend in the next step):
//   GET    /permissions?page&limit&search -> { permissions:[{_id,name,guard,createdAt,updatedAt}], total, page, limit, totalPages }
//   POST   /permissions                    { name }
//   PUT    /permissions/:id                { name }
//   DELETE /permissions/:id
//   POST   /permissions/delete-many        { ids:[...] }

export const getPermissionsApi = async (params = {}) => {
  const response = await api.get("/permissions", { params });
  return response.data;
};

export const createPermissionApi = async (payload) => {
  const response = await api.post("/permissions", payload);
  return response.data;
};

export const updatePermissionApi = async (id, payload) => {
  const response = await api.put(`/permissions/${id}`, payload);
  return response.data;
};

export const deletePermissionApi = async (id) => {
  const response = await api.delete(`/permissions/${id}`);
  return response.data;
};

export const deletePermissionsApi = async (ids) => {
  const response = await api.post("/permissions/delete-many", { ids });
  return response.data;
};
