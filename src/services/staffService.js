import api from "../api/axios";

// Create Staff
export const createStaffApi = (data) => {
  return api.post("/staff", data);
};

// Get Staff
export const getStaffApi = (params) => {
  return api.get("/staff", {
    params,
  });
};

// Update Staff
export const updateStaffApi = (id, data) => {
  return api.put(`/staff/${id}`, data);
};

// Delete Staff
export const deleteStaffApi = (id) => {
  return api.delete(`/staff/${id}`);
};
