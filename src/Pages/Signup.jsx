import { useState } from "react";
import { Alert, Button, CircularProgress, Typography } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { HiOutlineEye, HiOutlineEyeOff } from "react-icons/hi";
import { EmailOutlined, LockOutlined, PersonOutlined, PhoneAndroid } from "@mui/icons-material";
import customerApi from "../api/customerApi";
import { setCustomerAuth } from "../redux/customerAuth/customerAuthSlice";
import { showSuccess } from "../utilits/toast";
import CustomerAuthLayout from "../Components/CustomerAuthLayout";

const validate = (form) => {
  const errors = {};
  if (!/^[A-Za-z .'-]{2,100}$/.test(form.name.trim())) errors.name = "Enter a valid name (2-100 characters).";
  if (!/^[6-9]\d{9}$/.test(form.mobile)) errors.mobile = "Enter a valid 10-digit Indian mobile number.";
  if (!form.email.trim()) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Enter a valid email address.";
  if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/.test(form.password)) {
    errors.password = "Use 8-64 characters with uppercase, lowercase and a digit.";
  }
  if (form.confirmPassword !== form.password) errors.confirmPassword = "Passwords do not match.";
  return errors;
};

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

export default function Signup() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [form, setForm] = useState({ name: "", mobile: "", email: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const change = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: name === "mobile" ? value.replace(/\D/g, "").slice(0, 10) : value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setServerError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setServerError("");
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setLoading(true);
    try {
      const { data } = await customerApi.post("/customer/signup", {
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
      });
      dispatch(setCustomerAuth({ ...data, remember: true }));
      showSuccess("Account created successfully");
      navigate("/home", { replace: true });
    } catch (error) {
      const message = error.response?.data?.message || "Unable to create account.";
      if (/email/i.test(message)) setErrors((current) => ({ ...current, email: message }));
      else if (/mobile/i.test(message)) setErrors((current) => ({ ...current, mobile: message }));
      else setServerError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <CustomerAuthLayout>
      <div className="emsLogin__welcome">
        <Typography variant="h4" component="h1" className="emsLogin__welcomeTitle">
          Create account
        </Typography>
        <Typography className="emsLogin__welcomeSub">
          Sign up to book and manage your tickets.
        </Typography>
      </div>

      <form className="emsLogin__form" onSubmit={submit} noValidate>
        {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}

        <div className="emsLogin__mobileField">
          <label htmlFor="signup-name" className="emsLogin__mobileLabel">Full name</label>
          <div className={`emsLogin__mobileInputWrapper${errors.name ? " emsLogin__mobileInputWrapper--error" : ""}`}>
            <PersonOutlined className="emsLogin__mobileStartIcon" />
            <input
              id="signup-name"
              name="name"
              required
              value={form.name}
              onChange={change}
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "signup-name-error" : undefined}
              className="emsLogin__mobileInput"
            />
          </div>
          {errors.name && <span id="signup-name-error" className="customerAuth__fieldError">{errors.name}</span>}
        </div>

        <div className="emsLogin__mobileField">
          <label htmlFor="signup-mobile" className="emsLogin__mobileLabel">Mobile number</label>
          <div className={`emsLogin__mobileInputWrapper${errors.mobile ? " emsLogin__mobileInputWrapper--error" : ""}`}>
            <PhoneAndroid className="emsLogin__mobileStartIcon" />
            <input
              id="signup-mobile"
              name="mobile"
              type="tel"
              inputMode="numeric"
              required
              maxLength={10}
              value={form.mobile}
              onChange={change}
              autoComplete="tel"
              aria-invalid={Boolean(errors.mobile)}
              aria-describedby={errors.mobile ? "signup-mobile-error" : undefined}
              className="emsLogin__mobileInput"
            />
          </div>
          {errors.mobile && <span id="signup-mobile-error" className="customerAuth__fieldError">{errors.mobile}</span>}
        </div>

        <div className="emsLogin__mobileField">
          <label htmlFor="signup-email" className="emsLogin__mobileLabel">Email</label>
          <div className={`emsLogin__mobileInputWrapper${errors.email ? " emsLogin__mobileInputWrapper--error" : ""}`}>
            <EmailOutlined className="emsLogin__mobileStartIcon" />
            <input
              id="signup-email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={change}
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "signup-email-error" : undefined}
              className="emsLogin__mobileInput"
            />
          </div>
          {errors.email && <span id="signup-email-error" className="customerAuth__fieldError">{errors.email}</span>}
        </div>

        <div className="emsLogin__passwordField">
          <label htmlFor="signup-password" className="emsLogin__passwordLabel">Password</label>
          <div className={`emsLogin__passwordInputWrapper${errors.password ? " emsLogin__passwordInputWrapper--error" : ""}`}>
            <LockOutlined className="emsLogin__passwordStartIcon" />
            <input
              id="signup-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              value={form.password}
              onChange={change}
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={`signup-password-hint${errors.password ? " signup-password-error" : ""}`}
              className="emsLogin__passwordInput"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              onMouseDown={(event) => event.preventDefault()}
              className="emsLogin__passwordToggleBtn"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
            </button>
          </div>
          <span id="signup-password-hint" className="customerAuth__passwordHint">{passwordStrength(form.password)}</span>
          {errors.password && <span id="signup-password-error" className="emsLogin__passwordErrorText">{errors.password}</span>}
        </div>

        <div className="emsLogin__passwordField">
          <label htmlFor="signup-confirm-password" className="emsLogin__passwordLabel">Confirm password</label>
          <div className={`emsLogin__passwordInputWrapper${errors.confirmPassword ? " emsLogin__passwordInputWrapper--error" : ""}`}>
            <LockOutlined className="emsLogin__passwordStartIcon" />
            <input
              id="signup-confirm-password"
              name="confirmPassword"
              type={showConfirm ? "text" : "password"}
              required
              value={form.confirmPassword}
              onChange={change}
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? "signup-confirm-password-error" : undefined}
              className="emsLogin__passwordInput"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((value) => !value)}
              onMouseDown={(event) => event.preventDefault()}
              className="emsLogin__passwordToggleBtn"
              aria-label={showConfirm ? "Hide password" : "Show password"}
            >
              {showConfirm ? <HiOutlineEyeOff /> : <HiOutlineEye />}
            </button>
          </div>
          {errors.confirmPassword && <span id="signup-confirm-password-error" className="emsLogin__passwordErrorText">{errors.confirmPassword}</span>}
        </div>

        <Button
          fullWidth
          variant="contained"
          size="large"
          type="submit"
          className="emsLogin__button"
          disabled={loading}
        >
          {loading ? <CircularProgress size={24} color="inherit" /> : "Create Account"}
        </Button>

        <p className="customerAuth__footer">
          Already have an account?{" "}
          <Link className="customerAuth__link" to="/customer/login">Login</Link>
        </p>
      </form>
    </CustomerAuthLayout>
  );
}
