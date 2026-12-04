import { createSlice } from "@reduxjs/toolkit";
import { clearCustomerToken, readCustomerToken, writeCustomerToken } from "./customerTokenStorage";

const storedProfile = (() => {
  try {
    return JSON.parse(localStorage.getItem("customerProfile") || "null");
  } catch {
    return null;
  }
})();

const initialState = {
  token: readCustomerToken(),
  profile: storedProfile,
};

const customerAuthSlice = createSlice({
  name: "customerAuth",
  initialState,
  reducers: {
    setCustomerAuth(state, action) {
      state.token = action.payload.token;
      state.profile = action.payload.customer;
      writeCustomerToken(action.payload.token, action.payload.remember !== false);
      localStorage.setItem("customerProfile", JSON.stringify(action.payload.customer));
    },
    setCustomerProfile(state, action) {
      state.profile = action.payload;
      localStorage.setItem("customerProfile", JSON.stringify(action.payload));
    },
    clearCustomerAuth(state) {
      state.token = null;
      state.profile = null;
      clearCustomerToken();
      localStorage.removeItem("customerProfile");
    },
  },
});

export const { setCustomerAuth, setCustomerProfile, clearCustomerAuth } = customerAuthSlice.actions;
export default customerAuthSlice.reducer;
