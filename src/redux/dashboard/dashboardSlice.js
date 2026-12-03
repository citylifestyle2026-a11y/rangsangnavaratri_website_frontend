import { createSlice } from "@reduxjs/toolkit";
import { getDashboardSummary } from "./dashboardThunk";

const initialState = {
  dashboardData: null,
  loading: false,
  error: null,
  currentRequestId: null,
};

const dashboardSlice = createSlice({
  name: "dashboard",

  initialState,

  reducers: {
    clearDashboardState: (state) => {
      state.loading = false;
      state.error = null;
      state.dashboardData = null;
      state.currentRequestId = null;
    },
  },

  extraReducers: (builder) => {
    // ================= GET DASHBOARD SUMMARY =================
    builder
      .addCase(getDashboardSummary.pending, (state, action) => {
        state.loading = true;
        state.error = null;
        state.dashboardData = null;
        state.currentRequestId = action.meta.requestId;
      })
      .addCase(getDashboardSummary.fulfilled, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.dashboardData = action.payload.data;
        state.currentRequestId = null;
      })
      .addCase(getDashboardSummary.rejected, (state, action) => {
        if (state.currentRequestId !== action.meta.requestId) return;
        state.loading = false;
        state.error = action.payload;
        state.currentRequestId = null;
      });
  },
});

export const { clearDashboardState } = dashboardSlice.actions;

export default dashboardSlice.reducer;