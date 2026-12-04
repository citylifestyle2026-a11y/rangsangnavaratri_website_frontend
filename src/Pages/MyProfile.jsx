import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { EmailOutlined, LockOutlined, PersonOutlined, PhoneAndroid, PhotoCameraOutlined } from "@mui/icons-material";
import { HiOutlineEye, HiOutlineEyeOff } from "react-icons/hi";
import customerApi from "../api/customerApi";
import SiteHeader from "../Components/Home/SiteHeader";
import { setCustomerProfile } from "../redux/customerAuth/customerAuthSlice";
import { resolveCustomerProfileImageUrl } from "../utilits/customerProfileImage";
import { showError, showSuccess } from "../utilits/toast";
import "../assets/CSS/MyProfile.css";

const NAME_PATTERN = /^[A-Za-z .'-]{2,100}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_PATTERN = /^[6-9]\d{9}$/;
const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,64}$/;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const ALLOWED_PHOTO_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".heic"];
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/heic", "image/heif"];

const createStoredProfileImage = (file) => new Promise((resolve, reject) => {
  const objectUrl = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    try {
      const maxDimension = 512;
      const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Unable to prepare profile image storage.");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    } catch (error) {
      reject(error);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };
  image.onerror = () => {
    URL.revokeObjectURL(objectUrl);
    reject(new Error("This image format cannot be cached for the profile."));
  };
  image.src = objectUrl;
});

const getStoredProfileImage = () => {
  try {
    const storedProfile = JSON.parse(localStorage.getItem("customerProfile") || "null");
    return storedProfile?.profileImage?.startsWith("data:image/") ? storedProfile.profileImage : "";
  } catch {
    return "";
  }
};

const normalizeProfile = (customer = {}) => ({
  id: customer.id || customer._id || "",
  name: customer.name || "",
  mobile: String(customer.mobile || ""),
  mobileVerified: customer.mobileVerified === true,
  email: customer.email || "",
  profileImage: resolveCustomerProfileImageUrl(customer.profileImage),
  createdAt: customer.createdAt || "",
});

const initialsFor = (name) =>
  (name || "User").split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

const profileFormFor = (profile) => ({ name: profile.name, email: profile.email, mobile: profile.mobile });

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

const formatMemberSince = (createdAt) => {
  if (!createdAt || Number.isNaN(new Date(createdAt).getTime())) return "Member since —";
  return `Member since ${new Date(createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}`;
};

export default function MyProfile() {
  const dispatch = useDispatch();
  const photoInputRef = useRef(null);
  const previewUrlRef = useRef("");
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", mobile: "" });
  const [profileErrors, setProfileErrors] = useState({});
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [mobileOtp, setMobileOtp] = useState("");
  const [mobileOtpSentFor, setMobileOtpSentFor] = useState("");
  const [mobileDemoOtp, setMobileDemoOtp] = useState("");
  const [mobileDemoVerifiedFor, setMobileDemoVerifiedFor] = useState("");
  const [mobileOtpSending, setMobileOtpSending] = useState(false);
  const [mobileOtpVerifying, setMobileOtpVerifying] = useState(false);
  const [mobileVerificationError, setMobileVerificationError] = useState("");
  const [mobileOtpCooldown, setMobileOtpCooldown] = useState(0);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [savedPhotoPreview, setSavedPhotoPreview] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [showPasswords, setShowPasswords] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const { data } = await customerApi.get("/customer/me");
      const loaded = normalizeProfile(data.data || data.customer);
      loaded.profileImage = getStoredProfileImage() || loaded.profileImage;
      setProfile(loaded);
      setForm(profileFormFor(loaded));
      dispatch(setCustomerProfile(loaded));
    } catch (error) {
      setLoadError(error.response?.data?.message || "We couldn't load your profile. Please try again.");
    } finally {
      setLoadingProfile(false);
    }
  }, [dispatch]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (mobileOtpCooldown <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setMobileOtpCooldown((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [mobileOtpCooldown]);

  const hasProfileChanges = useMemo(() => {
    if (!profile) return false;
    return form.name.trim() !== profile.name
      || form.email.trim().toLowerCase() !== profile.email.toLowerCase()
      || Boolean(selectedPhoto)
      || (removePhoto && Boolean(profile.profileImage));
  }, [form, profile, removePhoto, selectedPhoto]);

  const mobileChanged = Boolean(profile) && form.mobile.trim() !== profile.mobile;
  const mobileError = profileErrors.mobile
    || (mobileChanged && !MOBILE_PATTERN.test(form.mobile.trim()) ? "Enter a valid 10-digit Indian mobile number." : "");
  const photoUrl = selectedPhoto || savedPhotoPreview ? previewUrl : removePhoto ? "" : profile?.profileImage;
  const showPhoto = photoUrl && !previewFailed;

  const changeProfileField = (event) => {
    const { name, value } = event.target;
    const nextValue = name === "mobile" ? value.replace(/\D/g, "").slice(0, 10) : value;
    setForm((current) => ({ ...current, [name]: nextValue }));
    setProfileErrors((current) => ({ ...current, [name]: "", server: "" }));
    if (name === "mobile" && nextValue !== form.mobile) {
      setMobileOtp("");
      setMobileOtpSentFor("");
      setMobileDemoOtp("");
      setMobileDemoVerifiedFor("");
      setMobileOtpCooldown(0);
      setMobileVerificationError("");
    }
  };

  const sendMobileVerificationCode = async () => {
    const mobile = form.mobile.trim();
    if (!MOBILE_PATTERN.test(mobile)) {
      setProfileErrors((current) => ({ ...current, mobile: "Enter a valid 10-digit Indian mobile number." }));
      return;
    }

    setMobileVerificationError("");
    setMobileOtpSending(true);
    try {
      if (import.meta.env.DEV) {
        const code = String(window.crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
        setMobileDemoOtp(code);
        setMobileOtpSentFor(mobile);
        setMobileOtp("");
        setMobileOtpCooldown(60);
        console.info("[Development only] MyProfile mobile verification code:", code);
        showSuccess("Development code generated. Check the browser console.");
        return;
      }

      const { data } = await customerApi.post("/customer/mobile/send-otp", { mobile });
      const resendAt = Date.parse(data.data?.resendAvailableAt || "");
      setMobileOtpSentFor(mobile);
      setMobileOtp("");
      setMobileOtpCooldown(Number.isNaN(resendAt) ? 60 : Math.max(0, Math.ceil((resendAt - Date.now()) / 1000)));
      showSuccess(data.message || "Verification code sent");
    } catch (error) {
      const message = error.response?.data?.message || "Unable to send a verification code.";
      setMobileVerificationError(message);
      showError(message);
    } finally {
      setMobileOtpSending(false);
    }
  };

  const verifyMobileNumber = async () => {
    const mobile = form.mobile.trim();
    if (mobileOtpSentFor !== mobile) {
      setMobileVerificationError("Send a verification code to this mobile number first.");
      return;
    }
    if (!MOBILE_PATTERN.test(mobile)) {
      setProfileErrors((current) => ({ ...current, mobile: "Enter a valid 10-digit Indian mobile number." }));
      return;
    }
    if (!/^\d{6}$/.test(mobileOtp)) {
      setMobileVerificationError("Enter the 6-digit verification code.");
      return;
    }

    if (import.meta.env.DEV) {
      if (mobileOtp !== mobileDemoOtp) {
        setMobileVerificationError("That development verification code is incorrect.");
        return;
      }
      setMobileDemoVerifiedFor(mobile);
      setMobileOtp("");
      setMobileDemoOtp("");
      setMobileOtpSentFor("");
      setMobileOtpCooldown(0);
      setMobileVerificationError("");
      showSuccess("Development code accepted. The mobile number was not saved to the server.");
      return;
    }

    setMobileVerificationError("");
    setMobileOtpVerifying(true);
    try {
      const { data } = await customerApi.post("/customer/mobile/verify-otp", { mobile, otp: mobileOtp });
      const updated = {
        ...profile,
        mobile: String(data.data?.mobile || mobile),
        mobileVerified: data.data?.mobileVerified ?? true,
      };
      setProfile(updated);
      setForm((current) => ({ ...current, mobile: updated.mobile }));
      dispatch(setCustomerProfile(updated));
      setMobileOtp("");
      setMobileOtpSentFor("");
      setMobileDemoOtp("");
      setMobileDemoVerifiedFor("");
      setMobileOtpCooldown(0);
      setMobileVerificationError("");
      showSuccess(data.message || "Mobile number verified successfully");
    } catch (error) {
      const message = error.response?.data?.message || "Unable to verify your mobile number.";
      setMobileVerificationError(message);
      showError(message);
    } finally {
      setMobileOtpVerifying(false);
    }
  };

  const choosePhoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    const allowedType = ALLOWED_PHOTO_TYPES.includes(file.type);
    const genericHeicType = extension === ".heic" && file.type === "application/octet-stream";
    if (!ALLOWED_PHOTO_EXTENSIONS.includes(extension) || !(allowedType || genericHeicType || !file.type)) {
      setProfileErrors((current) => ({ ...current, profileImage: "Choose a JPG, PNG, WEBP or HEIC image." }));
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setProfileErrors((current) => ({ ...current, profileImage: "The image must be 5 MB or smaller." }));
      return;
    }

    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = URL.createObjectURL(file);
    setPreviewUrl(previewUrlRef.current);
    setPreviewFailed(false);
    setSelectedPhoto(file);
    setSavedPhotoPreview(false);
    setRemovePhoto(false);
    setProfileErrors((current) => ({ ...current, profileImage: "" }));
  };

  const validateProfile = () => {
    const errors = {};
    if (!NAME_PATTERN.test(form.name.trim())) errors.name = "Enter a valid name (2-100 characters).";
    if (!form.email.trim()) errors.email = "Email is required.";
    else if (!EMAIL_PATTERN.test(form.email.trim())) errors.email = "Enter a valid email address.";
    setProfileErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!validateProfile() || !hasProfileChanges) return;

    setSavingProfile(true);
    setProfileErrors((current) => ({ ...current, server: "" }));
    let storedPhoto = "";
    let photoCacheFailed = false;
    if (selectedPhoto) {
      try {
        storedPhoto = await createStoredProfileImage(selectedPhoto);
      } catch {
        photoCacheFailed = true;
      }
    }
    const body = new FormData();
    body.append("name", form.name.trim());
    body.append("email", form.email.trim().toLowerCase());
    if (selectedPhoto) body.append("profileImage", selectedPhoto);
    if (removePhoto) body.append("removeImage", "true");

    try {
      const { data } = await customerApi.put("/customer/me", body);
      const responseProfile = data.data || data.customer || {};
      const updated = normalizeProfile({
        ...profile,
        ...responseProfile,
        profileImage: removePhoto
          ? ""
          : storedPhoto || responseProfile.profileImage || (selectedPhoto ? "" : profile.profileImage),
      });
      const keepLocalPreview = Boolean(selectedPhoto);
      setProfile(updated);
      setForm({ ...profileFormFor(updated), mobile: mobileChanged ? form.mobile : updated.mobile });
      setSelectedPhoto(null);
      setSavedPhotoPreview(keepLocalPreview);
      if (!keepLocalPreview) {
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = "";
        setPreviewUrl("");
      }
      setPreviewFailed(false);
      setRemovePhoto(false);
      setProfileErrors({});
      dispatch(setCustomerProfile(updated));
      if (photoCacheFailed && selectedPhoto && !updated.profileImage) {
        showError("Profile saved, but this image format could not be cached and the server returned no image URL.");
      } else {
        showSuccess(data.message || "Profile updated successfully");
      }
    } catch (error) {
      const message = error.response?.data?.message || "Unable to update your profile.";
      if (/email/i.test(message)) setProfileErrors((current) => ({ ...current, email: message }));
      else setProfileErrors((current) => ({ ...current, server: message }));
      showError(message);
    } finally {
      setSavingProfile(false);
    }
  };

  const cancelProfileChanges = () => {
    if (!profile) return;
    setForm(profileFormFor(profile));
    setMobileOtp("");
    setMobileOtpSentFor("");
    setMobileDemoOtp("");
    setMobileDemoVerifiedFor("");
    setMobileOtpCooldown(0);
    setMobileVerificationError("");
    setSelectedPhoto(null);
    if (!savedPhotoPreview) {
      setSavedPhotoPreview(false);
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
      setPreviewUrl("");
    }
    setPreviewFailed(false);
    setRemovePhoto(false);
    setProfileErrors({});
  };

  const removeProfilePhoto = () => {
    setSelectedPhoto(null);
    setSavedPhotoPreview(false);
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = "";
    setPreviewUrl("");
    setPreviewFailed(false);
    setRemovePhoto(Boolean(profile?.profileImage || savedPhotoPreview));
    setProfileErrors((current) => ({ ...current, profileImage: "" }));
  };

  const changePasswordField = (event) => {
    const { name, value } = event.target;
    setPasswords((current) => ({ ...current, [name]: value }));
    setPasswordErrors((current) => ({ ...current, [name]: "" }));
  };

  const updatePassword = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!passwords.currentPassword) errors.currentPassword = "Enter your current password.";
    if (!PASSWORD_PATTERN.test(passwords.newPassword)) {
      errors.newPassword = "Use 8-64 characters with uppercase, lowercase and a digit.";
    } else if (passwords.newPassword === passwords.currentPassword) {
      errors.newPassword = "Your new password must differ from your current password.";
    }
    if (passwords.confirmPassword !== passwords.newPassword) errors.confirmPassword = "Passwords do not match.";
    setPasswordErrors(errors);
    if (Object.keys(errors).length) return;

    setSavingPassword(true);
    try {
      const { data } = await customerApi.put("/customer/change-password", passwords);
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordErrors({});
      showSuccess(data.message || "Password updated successfully");
    } catch (error) {
      const message = error.response?.data?.message || "Unable to update your password.";
      if (/current password/i.test(message)) {
        setPasswordErrors((current) => ({ ...current, currentPassword: message }));
      } else if (/confirm|match/i.test(message)) {
        setPasswordErrors((current) => ({ ...current, confirmPassword: message }));
      } else if (/password/i.test(message)) {
        setPasswordErrors((current) => ({ ...current, newPassword: message }));
      }
      showError(message);
    } finally {
      setSavingPassword(false);
    }
  };

  const setPasswordVisibility = (field) => {
    setShowPasswords((current) => ({ ...current, [field]: !current[field] }));
  };

  const retryProfileLoad = () => {
    setLoadingProfile(true);
    setLoadError("");
    loadProfile();
  };

  return (
    <div className="publicSite customerAccount">
      <SiteHeader homeTheme />
      <main className="customerProfilePage">
        <div className="customerProfilePage__heading">
          <div>
            <h1>My Profile</h1>
            <nav className="customerProfileBreadcrumb" aria-label="Breadcrumb"><Link to="/home">Home</Link><span aria-hidden="true"> - </span><span aria-current="page">My Profile</span></nav>
          </div>
        </div>

        {loadingProfile ? (
          <div className="customerProfileSkeletonGrid" role="status" aria-label="Loading profile" aria-busy="true">
            <div className="customerProfileSkeletonCard"><span /><span /><span /><span /></div>
            <div className="customerProfileSkeletonCard"><span /><span /><span /><span /></div>
          </div>
        ) : loadError ? (
          <div className="customerProfileState" role="alert">
            <h2>We couldn&apos;t load your profile</h2>
            <p>{loadError}</p>
            <button type="button" className="customerProfileButton customerProfileButton--primary" onClick={retryProfileLoad}>Retry</button>
          </div>
        ) : (
          <div className="customerProfileGrid">
            <form className="customerProfileCard" onSubmit={saveProfile} noValidate>
              <div className="customerProfileCard__heading">
                <h2>Personal Information</h2>
              </div>

              {profileErrors.server && <p className="customerProfileError" role="alert">{profileErrors.server}</p>}

              <div className="customerProfilePhoto">
                <div className="customerProfileAvatar">
                  {showPhoto ? (
                    <img src={photoUrl} alt={`${profile.name || "Customer"} profile`} onError={() => setPreviewFailed(true)} />
                  ) : (
                    <span aria-label={`${profile.name || "Customer"} initials`}>{initialsFor(profile.name)}</span>
                  )}
                  <button
                    type="button"
                    className="customerProfilePhotoEdit"
                    aria-label="Choose a new profile photo"
                    aria-describedby={profileErrors.profileImage ? "profile-image-error" : undefined}
                    onClick={() => photoInputRef.current?.click()}
                  >
                    <PhotoCameraOutlined aria-hidden="true" />
                  </button>
                </div>
                <input
                  ref={photoInputRef}
                  className="customerProfileFileInput"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.heic,image/jpeg,image/png,image/webp,image/heic,image/heif"
                  onChange={choosePhoto}
                  aria-invalid={Boolean(profileErrors.profileImage)}
                  aria-describedby={profileErrors.profileImage ? "profile-image-error" : undefined}
                />
                <div className="customerProfilePhotoDetails">
                  <p>{formatMemberSince(profile.createdAt)}</p>
                  {profile.profileImage || selectedPhoto || savedPhotoPreview ? (
                    <button type="button" className="customerProfileRemovePhoto" onClick={removeProfilePhoto}>Remove photo</button>
                  ) : (
                    <span>JPG, PNG, WEBP or HEIC · max 5 MB</span>
                  )}
                  {selectedPhoto && previewFailed && <span>Preview unavailable for this image type; it will be converted when saved.</span>}
                </div>
              </div>
              {profileErrors.profileImage && <p id="profile-image-error" className="customerProfileError" role="alert">{profileErrors.profileImage}</p>}

              <div className="customerProfileFields">
                <div className="customerProfileField">
                  <label htmlFor="profile-name">Full name</label>
                  <div className="customerProfileInputWrap">
                    <PersonOutlined aria-hidden="true" />
                    <input
                      id="profile-name"
                      name="name"
                      value={form.name}
                      onChange={changeProfileField}
                      autoComplete="name"
                      aria-invalid={Boolean(profileErrors.name)}
                      aria-describedby={profileErrors.name ? "profile-name-error" : undefined}
                    />
                  </div>
                  {profileErrors.name && <p id="profile-name-error" className="customerProfileError">{profileErrors.name}</p>}
                </div>

                <div className="customerProfileField">
                  <label htmlFor="profile-mobile">Mobile number</label>
                  <div className="customerProfileInputWrap">
                    <PhoneAndroid aria-hidden="true" />
                    <input
                      id="profile-mobile"
                      name="mobile"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={form.mobile}
                      onChange={changeProfileField}
                      autoComplete="tel"
                      aria-invalid={Boolean(mobileError)}
                      aria-describedby={mobileError ? "profile-mobile-error" : mobileChanged ? "profile-mobile-help" : undefined}
                      disabled={mobileOtpSending || mobileOtpVerifying}
                    />
                  </div>
                  {mobileError && <p id="profile-mobile-error" className="customerProfileError">{mobileError}</p>}
                  {mobileChanged && (
                    <>
                      <p id="profile-mobile-help" className="customerProfileHelp">Verify the new number to update your mobile number.</p>
                      {mobileDemoVerifiedFor === form.mobile.trim() ? (
                        <p className="customerProfileHelp" role="status">
                          Development OTP accepted for testing only; the mobile number was not updated on the server.
                        </p>
                      ) : (
                        <div className="customerMobileVerification">
                          {mobileOtpSentFor === form.mobile.trim() && (
                            <>
                              <label htmlFor="mobile-verification-code">6-digit verification code</label>
                              <div className="customerProfileInputWrap">
                                <LockOutlined aria-hidden="true" />
                                <input
                                  id="mobile-verification-code"
                                  name="mobileVerificationCode"
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="one-time-code"
                                  maxLength={6}
                                  value={mobileOtp}
                                  onChange={(event) => {
                                    setMobileOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                                    setMobileVerificationError("");
                                  }}
                                  onKeyDown={(event) => {
                                    if (event.key === "Enter") {
                                      event.preventDefault();
                                      verifyMobileNumber();
                                    }
                                  }}
                                  aria-invalid={Boolean(mobileVerificationError)}
                                  aria-describedby={mobileVerificationError ? "mobile-verification-error" : "mobile-verification-help"}
                                />
                              </div>
                              <p id="mobile-verification-help" className="customerProfileHelp">
                                Enter the code sent to {form.mobile.trim()}.
                              </p>
                              {mobileVerificationError && (
                                <p id="mobile-verification-error" className="customerProfileError" role="alert">
                                  {mobileVerificationError}
                                </p>
                              )}
                            </>
                          )}
                          {mobileVerificationError && mobileOtpSentFor !== form.mobile.trim() && (
                            <p className="customerProfileError" role="alert">{mobileVerificationError}</p>
                          )}
                          <div className="customerMobileVerification__actions">
                            <button
                              type="button"
                              className={`customerProfileButton ${mobileOtpSentFor === form.mobile.trim() ? "customerProfileButton--secondary" : "customerProfileButton--primary"}`}
                              onClick={sendMobileVerificationCode}
                              disabled={mobileOtpSending || mobileOtpVerifying || mobileOtpCooldown > 0 || !MOBILE_PATTERN.test(form.mobile.trim())}
                            >
                              {mobileOtpSending
                                ? "Sending..."
                                : mobileOtpCooldown > 0
                                  ? `Resend code in ${mobileOtpCooldown}s`
                                  : mobileOtpSentFor === form.mobile.trim() ? "Resend code" : "Send verification code"}
                            </button>
                            {mobileOtpSentFor === form.mobile.trim() && (
                              <button
                                type="button"
                                className="customerProfileButton customerProfileButton--primary"
                                onClick={verifyMobileNumber}
                                disabled={mobileOtpVerifying || mobileOtpSending}
                              >
                                {mobileOtpVerifying ? "Verifying..." : "Verify mobile"}
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="customerProfileField">
                  <label htmlFor="profile-email">Email</label>
                  <div className="customerProfileInputWrap">
                    <EmailOutlined aria-hidden="true" />
                    <input
                      id="profile-email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={changeProfileField}
                      autoComplete="email"
                      aria-invalid={Boolean(profileErrors.email)}
                      aria-describedby={profileErrors.email ? "profile-email-error" : undefined}
                    />
                  </div>
                  {profileErrors.email && <p id="profile-email-error" className="customerProfileError">{profileErrors.email}</p>}
                </div>
              </div>

              <div className="customerProfileActions">
                <button type="submit" className="customerProfileButton customerProfileButton--primary" disabled={!hasProfileChanges || savingProfile}>
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
                <button type="button" className="customerProfileButton customerProfileButton--secondary" onClick={cancelProfileChanges} disabled={savingProfile}>
                  Cancel
                </button>
              </div>
            </form>

            <form className="customerProfileCard customerPasswordCard" onSubmit={updatePassword} noValidate>
              <div className="customerProfileCard__heading">
                <h2>Change Password</h2>
              </div>

              <div className="customerProfileFields">
                {[
                  ["currentPassword", "Current password", "current-password"],
                  ["newPassword", "New password", "new-password"],
                  ["confirmPassword", "Confirm new password", "new-password"],
                ].map(([field, label, autocomplete]) => {
                  const errorId = `password-${field}-error`;
                  const hintId = "password-strength-hint";
                  return (
                    <div className="customerProfileField" key={field}>
                      <label htmlFor={`password-${field}`}>{label}</label>
                      <div className="customerProfileInputWrap">
                        <LockOutlined aria-hidden="true" />
                        <input
                          id={`password-${field}`}
                          name={field}
                          type={showPasswords[field] ? "text" : "password"}
                          value={passwords[field]}
                          onChange={changePasswordField}
                          autoComplete={autocomplete}
                          aria-invalid={Boolean(passwordErrors[field])}
                          aria-describedby={[
                            field === "newPassword" ? hintId : "",
                            passwordErrors[field] ? errorId : "",
                          ].filter(Boolean).join(" ") || undefined}
                        />
                        <button
                          type="button"
                          className="customerPasswordVisibility"
                          onClick={() => setPasswordVisibility(field)}
                          onMouseDown={(event) => event.preventDefault()}
                          aria-label={showPasswords[field] ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                          aria-pressed={Boolean(showPasswords[field])}
                        >
                          {showPasswords[field] ? <HiOutlineEyeOff aria-hidden="true" /> : <HiOutlineEye aria-hidden="true" />}
                        </button>
                      </div>
                      {field === "newPassword" && <p id={hintId} className="customerProfileHelp">{passwordStrength(passwords.newPassword)}</p>}
                      {passwordErrors[field] && <p id={errorId} className="customerProfileError">{passwordErrors[field]}</p>}
                    </div>
                  );
                })}
              </div>

              <div className="customerPasswordActions">
                <button type="submit" className="customerProfileButton customerProfileButton--primary" disabled={savingPassword}>
                  {savingPassword ? "Updating..." : "Update Password"}
                </button>
                <Link className="customerProfileForgot" to="/customer/forgot-password">Forgot your password?</Link>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
