import api from "../api/axios";

// ================= GET MY ROLE (old read-only endpoint, kept) =================
export const getRoleApi = async () => {
  const response = await api.get("/roles");
  return response.data;
};

// ================= ROLES (management) =================
// Contract (implemented by the backend in the next step):
//   GET    /roles?page&limit&search -> { roles:[{_id,name,guard,permissions:[{_id,name}],createdAt,updatedAt}],
//                                         totalPermissions, total, page, limit, totalPages }
//   POST   /roles                    { name, permissions:[permissionId,...] }
//   PUT    /roles/:id                { name, permissions:[permissionId,...] }
//   DELETE /roles/:id
//   POST   /roles/delete-many        { ids:[...] }

export const getRolesApi = async (params = {}) => {
  const response = await api.get("/roles", { params });
  return response.data;
};

export const createRoleApi = async (payload) => {
  const response = await api.post("/roles", payload);
  return response.data;
};

export const updateRoleApi = async (id, payload) => {
  const response = await api.put(`/roles/${id}`, payload);
  return response.data;
};

export const deleteRoleApi = async (id) => {
  const response = await api.delete(`/roles/${id}`);
  return response.data;
};

export const deleteRolesApi = async (ids) => {
  const response = await api.post("/roles/delete-many", { ids });
  return response.data;
};
