import { createSlice } from "@reduxjs/toolkit";
import {
  createStaff,
  fetchStaff,
  updateStaff,
  deleteStaff,
} from "./staffThunk";

const initialState = {
  staff: [],
  pagination: {},

  loading: false,
  error: null,
  success: false,
  message: "",
};

const staffSlice = createSlice({
  name: "staff",
  initialState,

  reducers: {
    clearStaffState: (state) => {
      state.loading = false;
      state.error = null;
      state.success = false;
      state.message = "";
    },
  },

  extraReducers: (builder) => {
    // ================= CREATE STAFF =================
    builder
      .addCase(createStaff.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createStaff.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.message = action.payload.message;

        state.staff.unshift(action.payload.data);
      })
      .addCase(createStaff.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ================= FETCH STAFF =================
    builder
      .addCase(fetchStaff.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchStaff.fulfilled, (state, action) => {
        state.loading = false;

        state.staff = action.payload.data.users;
        state.pagination = action.payload.data.pagination;
      })
      .addCase(fetchStaff.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ================= UPDATE STAFF =================
    builder
      .addCase(updateStaff.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateStaff.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.message = action.payload.message;

        state.staff = state.staff.map((staff) =>
          staff._id === action.payload.data._id
            ? action.payload.data
            : staff
        );
      })
      .addCase(updateStaff.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ================= DELETE STAFF =================
    builder
      .addCase(deleteStaff.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteStaff.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.message = action.payload.message;

        state.staff = state.staff.filter(
          (staff) => staff._id !== action.meta.arg
        );
      })
      .addCase(deleteStaff.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
},
});

export const { clearStaffState } = staffSlice.actions;

export default staffSlice.reducer;