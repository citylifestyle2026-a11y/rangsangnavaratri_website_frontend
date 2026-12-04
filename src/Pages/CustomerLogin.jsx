import { useState } from "react";
import { Alert, Button, CircularProgress, Typography } from "@mui/material";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { HiOutlineEye, HiOutlineEyeOff } from "react-icons/hi";
import { EmailOutlined, LockOutlined } from "@mui/icons-material";
import customerApi from "../api/customerApi";
import { setCustomerAuth } from "../redux/customerAuth/customerAuthSlice";
import CustomerAuthLayout from "../Components/CustomerAuthLayout";

export default function CustomerLogin() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({ identifier: "", password: "" });
  const [generalError, setGeneralError] = useState("");
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const nextErrors = { identifier: "", password: "" };
    const trimmedIdentifier = identifier.trim();
    if (!trimmedIdentifier) {
      nextErrors.identifier = "Email or mobile number is required.";
    } else if (/^\d+$/.test(trimmedIdentifier) && !/^[6-9]\d{9}$/.test(trimmedIdentifier)) {
      nextErrors.identifier = "Enter a valid 10-digit mobile number.";
    } else if (!/^\d+$/.test(trimmedIdentifier) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedIdentifier)) {
      nextErrors.identifier = "Enter a valid email address or mobile number.";
    }
    if (!password) nextErrors.password = "Password is required.";
    setErrors(nextErrors);
    return !nextErrors.identifier && !nextErrors.password;
  };

  const handleMouseDownPassword = (event) => {
    event.preventDefault();
  };

  const submit = async (event) => {
    event.preventDefault();
    setGeneralError("");
    if (!validate()) return;
    setLoading(true);
    try {
      const trimmedIdentifier = identifier.trim();
      const payload = /^\d+$/.test(trimmedIdentifier)
        ? { mobile: trimmedIdentifier, password }
        : { email: trimmedIdentifier.toLowerCase(), password };
      const { data } = await customerApi.post("/customer/login", payload);
      dispatch(setCustomerAuth({ ...data, remember: rememberMe }));
      const requestedDestination = location.state?.from;
      const destination = typeof requestedDestination === "string"
        ? requestedDestination
        : requestedDestination?.pathname;
      navigate(destination || "/home", {
        replace: true,
        state: typeof requestedDestination === "object" ? requestedDestination?.state : undefined,
      });
    } catch (error) {
      setGeneralError(
        error.response?.status === 401
          ? "Invalid email/mobile or password"
          : error.response?.data?.message || "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <CustomerAuthLayout>
      <div className="emsLogin__welcome">
        <Typography variant="h4" component="h1" className="emsLogin__welcomeTitle">
          Sign in
        </Typography>
        <Typography className="emsLogin__welcomeSub">
          Enter your details to continue.
        </Typography>
      </div>

      <form className="emsLogin__form" onSubmit={submit} noValidate>
        {generalError && <Alert severity="error" sx={{ mb: 2 }}>{generalError}</Alert>}

        <div className="emsLogin__mobileField">
          <label htmlFor="customer-login" className="emsLogin__mobileLabel">
            Email or Mobile Number
          </label>
          <div className={`emsLogin__mobileInputWrapper${errors.identifier ? " emsLogin__mobileInputWrapper--error" : ""}`}>
            <EmailOutlined className="emsLogin__mobileStartIcon" />
            <input
              id="customer-login"
              name="login"
              type="text"
              required
              value={identifier}
              onChange={(event) => {
                setIdentifier(event.target.value);
                setErrors((current) => ({ ...current, identifier: "" }));
                setGeneralError("");
              }}
              autoComplete="username"
              aria-invalid={Boolean(errors.identifier)}
              aria-describedby={errors.identifier ? "customer-login-error" : undefined}
              className="emsLogin__mobileInput"
            />
          </div>
          {errors.identifier && <span id="customer-login-error" className="emsLogin__mobileErrorText">{errors.identifier}</span>}
        </div>

        <div className="emsLogin__passwordField">
          <label htmlFor="customer-password" className="emsLogin__passwordLabel">
            Password
          </label>
          <div className={`emsLogin__passwordInputWrapper${errors.password ? " emsLogin__passwordInputWrapper--error" : ""}`}>
            <LockOutlined className="emsLogin__passwordStartIcon" />
            <input
              id="customer-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setErrors((current) => ({ ...current, password: "" }));
                setGeneralError("");
              }}
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "customer-password-error" : undefined}
              className="emsLogin__passwordInput"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              onMouseDown={handleMouseDownPassword}
              className="emsLogin__passwordToggleBtn"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
            </button>
          </div>
          {errors.password && <span id="customer-password-error" className="emsLogin__passwordErrorText">{errors.password}</span>}
        </div>

        <div className="emsLogin__optionRow">
          <label className="emsLogin__remember" htmlFor="customer-remember-me">
            <input
              id="customer-remember-me"
              type="checkbox"
              className="emsLogin__rememberBox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            <span>Remember me</span>
          </label>
          <Link className="emsLogin__forgotLink customerAuth__link" to="/customer/forgot-password">
            Forgot Password?
          </Link>
        </div>

        <Button
          fullWidth
          variant="contained"
          size="large"
          type="submit"
          className="emsLogin__button"
          disabled={loading}
        >
          {loading ? <CircularProgress size={24} color="inherit" /> : "Login"}
        </Button>

        <p className="customerAuth__footer">
          Don&apos;t have an account?{" "}
          <Link className="customerAuth__link" to="/signup">Sign Up</Link>
        </p>
      </form>
    </CustomerAuthLayout>
  );
}
