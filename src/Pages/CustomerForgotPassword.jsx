import { useEffect, useState } from "react";
import { Alert, Button, CircularProgress, Typography } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { EmailOutlined, LockOutlined } from "@mui/icons-material";
import { HiOutlineEye, HiOutlineEyeOff } from "react-icons/hi";
import customerApi from "../api/customerApi";
import CustomerAuthLayout from "../Components/CustomerAuthLayout";
import { showSuccess } from "../utilits/toast";

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
const isValidPassword = (password) => /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/.test(password);

const passwordStrength = (password) => {
  if (!password) return "Use 8-64 characters with uppercase, lowercase and a digit.";
  const checks = [
    password.length >= 8 && password.length <= 64,
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
  ].filter(Boolean).length;
  return `Password strength: ${checks < 3 ? "weak" : checks === 3 ? "fair" : "strong"}.`;
};

export default function CustomerForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (step !== 2 || resendSeconds <= 0) return undefined;
    const timer = window.setTimeout(() => setResendSeconds((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [step, resendSeconds]);

  const clearError = (name) => {
    setErrors((current) => ({ ...current, [name]: "" }));
    setServerError("");
  };

  const requestOtp = async (event) => {
    event.preventDefault();
    setServerError("");
    if (!isValidEmail(email)) {
      setErrors({ email: "Enter a valid email address." });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await customerApi.post("/customer/forgot-password", { email: email.trim().toLowerCase() });
      setStep(2);
      setOtp("");
      setResendSeconds(30);
    } catch (error) {
      setServerError(error.response?.data?.message || "Unable to send the code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    if (resendSeconds > 0 || loading) return;
    setServerError("");
    setLoading(true);
    try {
      await customerApi.post("/customer/forgot-password", { email: email.trim().toLowerCase() });
      setOtp("");
      setResetToken("");
      setResendSeconds(30);
    } catch (error) {
      setServerError(error.response?.data?.message || "Unable to resend the code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    setServerError("");
    if (!/^\d{6}$/.test(otp)) {
      setErrors({ otp: "Enter the 6-digit code." });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const { data } = await customerApi.post("/customer/verify-reset-otp", {
        email: email.trim().toLowerCase(),
        otp,
      });
      setResetToken(data.resetToken);
      setStep(3);
    } catch (error) {
      setErrors({ otp: error.response?.data?.message || "Invalid or expired OTP." });
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setServerError("");
    const nextErrors = {};
    if (!isValidPassword(newPassword)) {
      nextErrors.newPassword = "Use 8-64 characters with uppercase, lowercase and a digit.";
    }
    if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await customerApi.post("/customer/reset-password", {
        resetToken,
        newPassword,
        confirmPassword,
      });
      showSuccess("Password reset successfully");
      navigate("/customer/login", { replace: true });
    } catch (error) {
      setServerError(error.response?.data?.message || "Unable to reset your password. Request a new code and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordMouseDown = (event) => event.preventDefault();

  return (
    <CustomerAuthLayout>
      {step === 1 && (
        <>
          <Typography variant="h5" component="h1" className="emsLogin__title">Forgot password</Typography>
          <Typography className="emsLogin__subtitle">Enter your registered email and we&apos;ll send you a reset code.</Typography>
          <form className="emsLogin__form" onSubmit={requestOtp} noValidate>
            {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
            <div className="emsLogin__mobileField">
              <label htmlFor="reset-email" className="emsLogin__mobileLabel">Registered email</label>
              <div className={`emsLogin__mobileInputWrapper${errors.email ? " emsLogin__mobileInputWrapper--error" : ""}`}>
                <EmailOutlined className="emsLogin__mobileStartIcon" />
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    clearError("email");
                  }}
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "reset-email-error" : undefined}
                  className="emsLogin__mobileInput"
                />
              </div>
              {errors.email && <span id="reset-email-error" className="emsLogin__mobileErrorText">{errors.email}</span>}
            </div>
            <Button fullWidth variant="contained" size="large" type="submit" className="emsLogin__button" disabled={loading}>
              {loading ? <CircularProgress size={24} color="inherit" /> : "Send OTP"}
            </Button>
          </form>
        </>
      )}

      {step === 2 && (
        <>
          <Typography variant="h5" component="h1" className="emsLogin__title">Verify your email</Typography>
          <Typography className="emsLogin__subtitle">Enter the 6-digit code sent to {email}.</Typography>
          <form className="emsLogin__form" onSubmit={verifyOtp} noValidate>
            {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
            <div className="emsLogin__mobileField">
              <label htmlFor="reset-otp" className="emsLogin__mobileLabel">One-time code</label>
              <div className={`emsLogin__mobileInputWrapper${errors.otp ? " emsLogin__mobileInputWrapper--error" : ""}`}>
                <input
                  id="reset-otp"
                  name="otp"
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(event) => {
                    setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                    clearError("otp");
                  }}
                  autoComplete="one-time-code"
                  aria-invalid={Boolean(errors.otp)}
                  aria-describedby={errors.otp ? "reset-otp-error" : undefined}
                  className="emsLogin__mobileInput"
                />
              </div>
              {errors.otp && <span id="reset-otp-error" className="emsLogin__mobileErrorText">{errors.otp}</span>}
            </div>
            <div className="customerAuth__resendRow">
              <span className="customerAuth__resendTimer" aria-live="polite">
                {resendSeconds > 0 ? `Resend code in ${resendSeconds}s` : "Didn't receive a code?"}
              </span>
              <button type="button" className="emsLogin__forgotLink" disabled={resendSeconds > 0 || loading} onClick={resendOtp}>
                Resend OTP
              </button>
            </div>
            <Button fullWidth variant="contained" size="large" type="submit" className="emsLogin__button" disabled={loading}>
              {loading ? <CircularProgress size={24} color="inherit" /> : "Verify"}
            </Button>
          </form>
        </>
      )}

      {step === 3 && (
        <>
          <Typography variant="h5" component="h1" className="emsLogin__title">Create a new password</Typography>
          <Typography className="emsLogin__subtitle">Choose a strong password for your account.</Typography>
          <form className="emsLogin__form" onSubmit={resetPassword} noValidate>
            {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
            <div className="emsLogin__passwordField">
              <label htmlFor="new-password" className="emsLogin__passwordLabel">New password</label>
              <div className={`emsLogin__passwordInputWrapper${errors.newPassword ? " emsLogin__passwordInputWrapper--error" : ""}`}>
                <LockOutlined className="emsLogin__passwordStartIcon" />
                <input
                  id="new-password"
                  name="newPassword"
                  type={showPassword ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    clearError("newPassword");
                  }}
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.newPassword)}
                  aria-describedby={`reset-password-hint${errors.newPassword ? " reset-password-error" : ""}`}
                  className="emsLogin__passwordInput"
                />
                <button type="button" onClick={() => setShowPassword((value) => !value)} onMouseDown={handlePasswordMouseDown} className="emsLogin__passwordToggleBtn" aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                </button>
              </div>
              <span id="reset-password-hint" className="customerAuth__passwordHint">{passwordStrength(newPassword)}</span>
              {errors.newPassword && <span id="reset-password-error" className="emsLogin__passwordErrorText">{errors.newPassword}</span>}
            </div>
            <div className="emsLogin__passwordField">
              <label htmlFor="confirm-new-password" className="emsLogin__passwordLabel">Confirm new password</label>
              <div className={`emsLogin__passwordInputWrapper${errors.confirmPassword ? " emsLogin__passwordInputWrapper--error" : ""}`}>
                <LockOutlined className="emsLogin__passwordStartIcon" />
                <input
                  id="confirm-new-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    clearError("confirmPassword");
                  }}
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={errors.confirmPassword ? "confirm-new-password-error" : undefined}
                  className="emsLogin__passwordInput"
                />
                <button type="button" onClick={() => setShowConfirmPassword((value) => !value)} onMouseDown={handlePasswordMouseDown} className="emsLogin__passwordToggleBtn" aria-label={showConfirmPassword ? "Hide password" : "Show password"}>
                  {showConfirmPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
                </button>
              </div>
              {errors.confirmPassword && <span id="confirm-new-password-error" className="emsLogin__passwordErrorText">{errors.confirmPassword}</span>}
            </div>
            <Button fullWidth variant="contained" size="large" type="submit" className="emsLogin__button" disabled={loading}>
              {loading ? <CircularProgress size={24} color="inherit" /> : "Reset Password"}
            </Button>
          </form>
        </>
      )}

      <p className="customerAuth__footer">
        <Link className="customerAuth__link" to="/customer/login">Back to Login</Link>
      </p>
    </CustomerAuthLayout>
  );
}
