import { createAsyncThunk } from "@reduxjs/toolkit";
import {
  createStaffApi,
  getStaffApi,
  updateStaffApi,
  deleteStaffApi,
} from "../../services/staffService";
import { getApiErrorMessage, UPLOAD_NETWORK_MESSAGE } from "../../utilits/apiError";

// ==================== CREATE STAFF ====================
export const createStaff = createAsyncThunk(
  "staff/createStaff",
  async (data, thunkAPI) => {
    try {
      const response = await createStaffApi(data);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Failed to create staff", { networkMessage: UPLOAD_NETWORK_MESSAGE })
      );
    }
  }
);

// ==================== FETCH STAFF ====================
export const fetchStaff = createAsyncThunk(
  "staff/fetchStaff",
  async (params, thunkAPI) => {
    try {
      const response = await getStaffApi(params);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Failed to fetch staff")
      );
    }
  }
);

// ==================== UPDATE STAFF ====================
export const updateStaff = createAsyncThunk(
  "staff/updateStaff",
  async ({ id, data }, thunkAPI) => {
    try {
      const response = await updateStaffApi(id, data);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Failed to update staff", { networkMessage: UPLOAD_NETWORK_MESSAGE })
      );
    }
  }
);

// ==================== DELETE STAFF ====================
export const deleteStaff = createAsyncThunk(
  "staff/deleteStaff",
  async (id, thunkAPI) => {
    try {
      const response = await deleteStaffApi(id);
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Failed to delete staff")
      );
    }
  }
);