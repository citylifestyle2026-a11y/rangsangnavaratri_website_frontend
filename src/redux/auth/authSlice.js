import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { loginApi } from "../../services/authService";
import { getProfileApi } from "../../services/authService";
import { updateProfileApi } from "../../services/authService";
import { resetPasswordApi } from "../../services/authService";
import { logoutApi } from "../../services/authService";
import {
  forgotPasswordApi,
  verifyResetOtpApi,
  resetPasswordWithOtpApi,
} from "../../services/authService";
import { getApiErrorMessage, UPLOAD_NETWORK_MESSAGE } from "../../utilits/apiError";

// post api login
export const login = createAsyncThunk(
  "auth/login",
  async (data, thunkAPI) => {
    try {
      return await loginApi(data);
    } catch (error) {
      // Always trust the backend's actual message when present. The
      // backend intentionally returns the SAME generic message
      // ("Invalid email/mobile or password") whether the username or
      // the password was wrong â€” that's a deliberate security choice
      // to avoid leaking which credential was incorrect. The frontend
      // must never relabel that as something more specific (e.g.
      // "Invalid username") and must never guess based on its own logic.
      // getApiErrorMessage returns that backend message untouched when there
      // is one; only when there is none does it fall back to the texts below.
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(
          error,
          "Something went wrong while signing in. Please try again.",
          {
            networkMessage:
              "Network error. Please check your connection and try again.",
          }
        )
      );
    }
  }
);

//get api login
export const getProfile = createAsyncThunk(
  "auth/profile",

  async (_, thunkAPI) => {
    try {
      const result = await getProfileApi();
      if (!result?.data || typeof result.data !== "object" || result.success === false) {
        return thunkAPI.rejectWithValue("Unable to verify access");
      }
      return result;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Failed to load profile")
      );
    }
  },
  {
    condition: (_, { getState }) => {
      const { token, profileRequestId } = getState().auth;
      return Boolean(token) && token === localStorage.getItem("token") && !profileRequestId;
    },
  }
);

// put api update profile â€” accepts ONLY { name, email, mobile }
export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (data, thunkAPI) => {
    try {
      return await updateProfileApi(data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Failed to update profile", { networkMessage: UPLOAD_NETWORK_MESSAGE })
      );
    }
  }
);

// post api reset password â€” accepts ONLY
// { currentPassword, newPassword, confirmPassword }
export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async (data, thunkAPI) => {
    try {
      return await resetPasswordApi(data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Failed to reset password")
      );
    }
  }
);

// ===== Forgot Password (OTP, via email) â€” public, used from the Login
// page for someone who is NOT logged in and doesn't remember their
// password. Three-step flow: request OTP -> verify OTP -> set new
// password. Kept entirely separate from the authenticated
// `resetPassword` thunk above (that one requires currentPassword and a
// valid session token; this one requires neither).

// post api forgot password â€” accepts ONLY { email }
export const forgotPassword = createAsyncThunk(
  "auth/forgotPassword",
  async (data, thunkAPI) => {
    try {
      return await forgotPasswordApi(data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Failed to send reset OTP")
      );
    }
  }
);

// post api verify reset otp â€” accepts ONLY { email, otp }
export const verifyResetOtp = createAsyncThunk(
  "auth/verifyResetOtp",
  async (data, thunkAPI) => {
    try {
      return await verifyResetOtpApi(data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Invalid or expired OTP")
      );
    }
  }
);

// post api reset password with otp â€” accepts ONLY
// { email, otp, newPassword, confirmPassword }
export const resetPasswordWithOtp = createAsyncThunk(
  "auth/resetPasswordWithOtp",
  async (data, thunkAPI) => {
    try {
      return await resetPasswordWithOtpApi(data);
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Failed to reset password")
      );
    }
  }
);

// post api logout â€” best-effort backend notification only. The backend
// uses stateless JWT (confirmed: it does nothing except return
// { success: true }), so the UI never waits on this. Local logout
// (clearAuth) is what actually logs the user out and is dispatched
// synchronously by the caller, independent of this thunk's result.
export const logout = createAsyncThunk(
  "auth/logout",
  async (_, thunkAPI) => {
    try {
      return await logoutApi();
    } catch (error) {
      return thunkAPI.rejectWithValue(
        getApiErrorMessage(error, "Logout failed")
      );
    }
  }
);

// Shared local cleanup. Used by the synchronous clearAuth reducer (the
// instant path, dispatched directly by the UI) AND as a safety net by
// logout.fulfilled/logout.rejected in case something dispatches the
// logout thunk directly without clearing first â€” either way the result
// is the same, nothing is duplicated.
const clearAuthState = (state) => {
  state.user = null;
  state.token = null;
  state.loginRequestId = null;
  state.loading = false;
  state.error = null;

  state.profile = null;
  state.profileLoading = false;
  state.profileRefreshing = false;
  state.profileError = null;
  state.profileRequestId = null;

  state.updateRequestId = null;
  state.updateLoading = false;
  state.updateError = null;

  state.resetPasswordLoading = false;
  state.resetPasswordError = null;
  state.resetPasswordSuccess = null;

  state.forgotPasswordLoading = false;
  state.forgotPasswordError = null;
  state.forgotPasswordSuccess = null;

  state.verifyResetOtpLoading = false;
  state.verifyResetOtpError = null;
  state.verifyResetOtpSuccess = null;

  state.resetPasswordWithOtpLoading = false;
  state.resetPasswordWithOtpError = null;
  state.resetPasswordWithOtpSuccess = null;

  state.logoutLoading = false;

  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

// Keep display fields in the login cache fresh, but never retain cached
// role permissions that the latest server profile did not return.
const syncUserProfile = (state, latest) => {
  if (!state.user || !latest) return;

  const authorizationFields = [
    "role",
    "roleId",
    "roleName",
    "permissionNames",
    "permissions",
  ];
  const user = { ...state.user };
  authorizationFields.forEach((field) => {
    delete user[field];
    if (Object.prototype.hasOwnProperty.call(latest, field)) {
      user[field] = latest[field];
    }
  });

  state.user = {
    ...user,
    profileImage: latest.profileImage,
    profileImagePublicId: latest.profileImagePublicId,
  };

  localStorage.setItem("user", JSON.stringify(state.user));
};

const authSlice = createSlice({
  name: "auth",

  initialState: {
    user: JSON.parse(localStorage.getItem("user")) || null,
    token: localStorage.getItem("token") || null,
    loginRequestId: null,
    loading: false,
    error: null,

    // Get Profile state â€” kept separate from login's loading/error so
    // fetching the profile never affects the Login page's spinner/alert.
    profile: null,
    profileLoading: Boolean(localStorage.getItem("token")),
    profileRefreshing: false,
    profileError: null,
    profileRequestId: null,

    // Update Profile state â€” kept separate from both of the above so
    // editing the profile never affects the initial page-load spinner
    // or the Login page's loading/error.
    updateRequestId: null,
    updateLoading: false,
    updateError: null,

    // Reset Password state â€” passwords themselves are NEVER stored here,
    // only the request status/message.
    resetPasswordLoading: false,
    resetPasswordError: null,
    resetPasswordSuccess: null,

    // Forgot Password (OTP, via email) state â€” the public, not-logged-in
    // flow used from the Login page. Kept separate from resetPassword*
    // above and from each other so each step's loading/error/success can
    // be shown independently as the user moves through the flow.
    forgotPasswordLoading: false,
    forgotPasswordError: null,
    forgotPasswordSuccess: null,

    verifyResetOtpLoading: false,
    verifyResetOtpError: null,
    verifyResetOtpSuccess: null,

    resetPasswordWithOtpLoading: false,
    resetPasswordWithOtpError: null,
    resetPasswordWithOtpSuccess: null,

    // Logout state
    logoutLoading: false,
  },

  reducers: {
    // Called when the Edit Profile modal opens, so a stale error from a
    // previous failed attempt doesn't reappear on a fresh open.
    resetProfileUpdateState: (state) => {
      state.updateLoading = false;
      state.updateError = null;
    },

    // Called when the Reset Password form opens/closes, so a stale
    // success/error message from a previous attempt doesn't linger.
    resetPasswordState: (state) => {
      state.resetPasswordLoading = false;
      state.resetPasswordError = null;
      state.resetPasswordSuccess = null;
    },

    // Called when the Login page's Forgot Password flow opens/closes
    // (or moves back to the "Sign In" view), so stale
    // loading/error/success from a previous attempt doesn't linger
    // across the email -> OTP -> new-password steps.
    resetForgotPasswordState: (state) => {
      state.forgotPasswordLoading = false;
      state.forgotPasswordError = null;
      state.forgotPasswordSuccess = null;

      state.verifyResetOtpLoading = false;
      state.verifyResetOtpError = null;
      state.verifyResetOtpSuccess = null;

      state.resetPasswordWithOtpLoading = false;
      state.resetPasswordWithOtpError = null;
      state.resetPasswordWithOtpSuccess = null;
    },

    // Instant, synchronous local logout. This is what the UI dispatches
    // directly â€” it does NOT wait on any network request, so the user
    // is logged out and free to navigate immediately.
    clearAuth: (state) => {
      clearAuthState(state);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state, action) => {
        clearAuthState(state);
        state.loginRequestId = action.meta.requestId;
        state.loading = true;
        state.error = null;
      })

      .addCase(login.fulfilled, (state, action) => {
        if (state.loginRequestId !== action.meta.requestId) return;
        state.loginRequestId = null;
        state.loading = false;

        state.user = action.payload.user;
        state.token = action.payload.token;
        state.updateRequestId = null;
        state.updateLoading = false;
        state.logoutLoading = false;
        state.profile = null;
        state.profileRefreshing = false;
        state.profileLoading = true;
        state.profileError = null;
        state.profileRequestId = null;

        // Save token
        localStorage.setItem(
          "token",
          action.payload.token
        );

        // Save user
        localStorage.setItem(
          "user",
          JSON.stringify(action.payload.user)
        );
      })

      .addCase(login.rejected, (state, action) => {
        if (state.loginRequestId !== action.meta.requestId) return;
        state.loginRequestId = null;
        state.loading = false;
        state.error = action.payload;
      })

      .addCase(getProfile.pending, (state, action) => {
        state.profileLoading = !state.profile;
        state.profileRefreshing = Boolean(state.profile);
        state.profileError = null;
        state.profileRequestId = action.meta.requestId;
      })

      .addCase(getProfile.fulfilled, (state, action) => {
        if (state.profileRequestId !== action.meta.requestId || state.token !== localStorage.getItem("token")) return;
        state.profileLoading = false;
        state.profileRefreshing = false;
        state.profileRequestId = null;
        // Backend response shape is { success, data }, not { user }.
        // data never includes password (backend excludes it).
        state.profile = action.payload.data;

        syncUserProfile(state, action.payload.data);
      })

      .addCase(getProfile.rejected, (state, action) => {
        if (state.profileRequestId !== action.meta.requestId) return;
        const currentToken = localStorage.getItem("token");
        if (!currentToken) {
          clearAuthState(state);
          return;
        }
        if (state.token !== currentToken) return;
        state.profileLoading = false;
        state.profileRefreshing = false;
        state.profileRequestId = null;
        state.profile = null;
        state.profileError = action.payload || "Failed to verify access";
        state.updateRequestId = null;
        state.updateLoading = false;
      })

      .addCase(updateProfile.pending, (state, action) => {
        state.updateRequestId = action.meta.requestId;
        state.updateLoading = true;
        state.updateError = null;
      })

      .addCase(updateProfile.fulfilled, (state, action) => {
        if (!state.token || state.token !== localStorage.getItem("token") || state.updateRequestId !== action.meta.requestId) return;
        state.updateRequestId = null;
        state.updateLoading = false;
        if (!state.profile) return;
        // Profile edits only change contact details and the avatar. A late
        // edit response must never restore permissions removed by a refresh.
        const updated = action.payload.data;
        for (const field of ["name", "email", "mobile", "profileImage", "profileImagePublicId"]) {
          if (Object.hasOwn(updated, field)) state.profile[field] = updated[field];
        }
        syncUserProfile(state, state.profile);
      })

      .addCase(updateProfile.rejected, (state, action) => {
        if (state.updateRequestId !== action.meta.requestId) return;
        state.updateRequestId = null;
        state.updateLoading = false;
        state.updateError = action.payload;
      })

      .addCase(resetPassword.pending, (state) => {
        state.resetPasswordLoading = true;
        state.resetPasswordError = null;
        state.resetPasswordSuccess = null;
      })

      .addCase(resetPassword.fulfilled, (state, action) => {
        state.resetPasswordLoading = false;
        // Reset Password does not touch name/email/mobile/role/status,
        // so state.profile is intentionally left untouched here.
        state.resetPasswordSuccess =
          action.payload?.message || "Password reset successfully";
      })

      .addCase(resetPassword.rejected, (state, action) => {
        state.resetPasswordLoading = false;
        state.resetPasswordError = action.payload;
      })

      .addCase(forgotPassword.pending, (state) => {
        state.forgotPasswordLoading = true;
        state.forgotPasswordError = null;
        state.forgotPasswordSuccess = null;
      })

      .addCase(forgotPassword.fulfilled, (state) => {
        state.forgotPasswordLoading = false;
        // Fixed wording per requirement â€” intentionally not using
        // action.payload?.message here (that's the backend's generic
        // account-exists-or-not message; the actual API/OTP logic behind
        // it is unchanged, this only controls what text this alert shows).
        state.forgotPasswordSuccess =
          "OTP has been sent to your registered email address. Please check your Inbox. If you don't see the email, please check your Spam/Junk folder as well.";
      })

      .addCase(forgotPassword.rejected, (state, action) => {
        state.forgotPasswordLoading = false;
        state.forgotPasswordError = action.payload;
      })

      .addCase(verifyResetOtp.pending, (state) => {
        state.verifyResetOtpLoading = true;
        state.verifyResetOtpError = null;
        state.verifyResetOtpSuccess = null;
      })

      .addCase(verifyResetOtp.fulfilled, (state, action) => {
        state.verifyResetOtpLoading = false;
        state.verifyResetOtpSuccess =
          action.payload?.message || "OTP verified. You can now set a new password.";
      })

      .addCase(verifyResetOtp.rejected, (state, action) => {
        state.verifyResetOtpLoading = false;
        state.verifyResetOtpError = action.payload;
      })

      .addCase(resetPasswordWithOtp.pending, (state) => {
        state.resetPasswordWithOtpLoading = true;
        state.resetPasswordWithOtpError = null;
        state.resetPasswordWithOtpSuccess = null;
      })

      .addCase(resetPasswordWithOtp.fulfilled, (state, action) => {
        state.resetPasswordWithOtpLoading = false;
        state.resetPasswordWithOtpSuccess =
          action.payload?.message || "Password reset successfully";
      })

      .addCase(resetPasswordWithOtp.rejected, (state, action) => {
        state.resetPasswordWithOtpLoading = false;
        state.resetPasswordWithOtpError = action.payload;
      })

      .addCase(logout.pending, (state) => {
        state.logoutLoading = true;
      })

      // Safety net only â€” under normal use the UI has already called
      // clearAuth() synchronously before this ever settles.
      .addCase(logout.fulfilled, (state) => {
        if (state.logoutLoading && state.token === localStorage.getItem("token")) clearAuthState(state);
      })

      .addCase(logout.rejected, (state) => {
        if (state.logoutLoading && state.token === localStorage.getItem("token")) clearAuthState(state);
      });
  },

});

export const {
  resetProfileUpdateState,
  resetPasswordState,
  resetForgotPasswordState,
  clearAuth,
} = authSlice.actions;

export default authSlice.reducer;