import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaTimes, FaPencilAlt, FaUser } from "react-icons/fa";
import { HiOutlineEye, HiOutlineEyeOff } from "react-icons/hi";
import { createStaff, updateStaff, fetchStaff } from "../redux/staff/staffThunk";
import { clearStaffState } from "../redux/staff/staffSlice";
import "../assets/CSS/CreateStaffModal.css";
import { showError, showSuccess } from "../utilits/toast";
import { getErrorText } from "../utilits/apiError";
import { getRolesApi } from "../services/roleService";
import {
  isValidMobileNumber,
  toLocalMobileNumber,
  LOCAL_MOBILE_ERROR_MESSAGE,
} from "../utilits/mobileNumber";

const getAssignedRoleId = (staffMember) => {
  const assignedRole = staffMember?.roleId ?? staffMember?.role;
  return typeof assignedRole === "object"
    ? assignedRole?._id || ""
    : assignedRole || "";
};

export default function CreateStaffModal({
  onClose,
  isEditMode = false,
  editStaffData = null,
  currentPage = 1,
  rowsPerPage = 10,
  search = "",
}) {
  const dispatch = useDispatch();

  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    email: "",
    role: "",
    password: "",
    confirmPassword: "",
  });

  const [roleOptions, setRoleOptions] = useState([]);
  const [roleLoading, setRoleLoading] = useState(true);
  const [roleLoadError, setRoleLoadError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getRolesApi({ page: 1, limit: 100 });
        const list = (res.roles || []).map((r) => ({ value: r._id, label: r.name }));
        if (active) {
          setRoleOptions(list);
          if (list.length === 0) {
            setRoleLoadError("No roles are available. Create a role before adding a staff member.");
          }
        }
      } catch (err) {
        if (active) setRoleLoadError(getErrorText(err, "Failed to load roles."));
      } finally {
        if (active) setRoleLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const { loading, error } = useSelector((state) => state.staff);

  const fileInputRef = useRef(null);

  const [profileImage, setProfileImage] = useState(
    isEditMode && editStaffData
      ? editStaffData.profileImage || null
      : null
  );

  const [imageFile, setImageFile] = useState(null);

  const [formErrors, setFormErrors] = useState({});

  // Independent show/hide state for each password field — toggling one
  // never affects the other.
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    dispatch(clearStaffState());
  }, [dispatch]);

  useEffect(() => {
    if (isEditMode && editStaffData) {
      setFormData({
        name: editStaffData.name || "",
        mobile: editStaffData.mobile || "",
        email:
          editStaffData.email === "-"
            ? ""
            : editStaffData.email || "",
        role: getAssignedRoleId(editStaffData),
        password: "",
        confirmPassword: "",
      });

      setProfileImage(editStaffData.profileImage || null);
      setImageFile(null);
    } else {
      setFormData({
        name: "",
        mobile: "",
        email: "",
        role: "",
        password: "",
        confirmPassword: "",
      });

      setProfileImage(null);
      setImageFile(null);
    }
  }, [isEditMode, editStaffData]);

  // Upload Image
  const handleImageUpload = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      showError("Only PNG, JPG, JPEG and WEBP files are allowed.");
      return;
    }

    // ================= IMAGE SIZE LIMIT =================
    // Staff profile photo: images up to 100 MB are now allowed, matching
    // the backend's upload limit (middlewares/upload.middleware.js —
    // POST/PUT /api/staff now uses the same 100 MB middleware as the
    // Registration photo uploads). Only files over 100 MB are rejected
    // here, before they're ever sent to the server.
    if (file.size > 100 * 1024 * 1024) {
      showError("Image size should be less than 100MB.");
      return;
    }

    setImageFile(file);
    setProfileImage(URL.createObjectURL(file));
  };

  // Remove Image
  const handleRemoveImage = () => {
    setProfileImage(null);
    setImageFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Validation
  const validate = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = "Name is required.";
    }

    if (!roleOptions.some((option) => option.value === formData.role)) {
      errors.role = "Select a valid role.";
    }

    if (!formData.mobile.trim()) {
      errors.mobile = "Mobile number is required.";
    } else if (!isValidMobileNumber(formData.mobile)) {
      errors.mobile = LOCAL_MOBILE_ERROR_MESSAGE;
    }

    if (
      formData.email &&
      !/^\S+@\S+\.\S+$/.test(formData.email)
    ) {
      errors.email = "Enter a valid email address.";
    }

    if (!isEditMode) {
      if (!formData.password) {
        errors.password = "Password is required.";
      } else if (formData.password.length < 8) {
        errors.password =
          "Password must be at least 8 characters.";
      }

      if (!formData.confirmPassword) {
        errors.confirmPassword =
          "Please confirm your password.";
      }
    }

    if (
      (formData.password || formData.confirmPassword) &&
      formData.password !== formData.confirmPassword
    ) {
      errors.confirmPassword = "Passwords do not match.";
    }

    setFormErrors(errors);

    return Object.keys(errors).length === 0;
  };

  // Handle Change
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    const payload = new FormData();

    payload.append("name", formData.name);
    // 10 digits, whether or not 91 / +91 was typed.
    payload.append("mobile", toLocalMobileNumber(formData.mobile));
    if (formData.email.trim()) {
      payload.append("email", formData.email.trim());
    }
    payload.append("role", formData.role);

    if (formData.password) {
      payload.append("password", formData.password);
    }

    if (formData.confirmPassword) {
      payload.append(
        "confirmPassword",
        formData.confirmPassword
      );
    }

    if (imageFile) {
      payload.append("profileImage", imageFile);
    }

    try {
      if (isEditMode) {
        await dispatch(
          updateStaff({
            id: editStaffData._id,
            data: payload,
          })
        ).unwrap();

        showSuccess("Staff updated successfully");
      } else {
        await dispatch(createStaff(payload)).unwrap();

        showSuccess("Staff created successfully");
      }

      // Refetch using the list's actual current page/limit/search instead
      // of relying on the list to somehow already reflect the change —
      // previously nothing refetched the list after create/edit, so a
      // newly created or edited staff member would not appear until some other
      // state change (page, rows-per-page, or search) happened to
      // re-trigger Staff.jsx's own fetch effect.
      dispatch(
        fetchStaff({
          page: currentPage,
          limit: rowsPerPage,
          search,
        })
      );

      dispatch(clearStaffState());

      onClose();
    } catch (err) {
      showError(getErrorText(err, "Something went wrong"));
    }
  };
  return (
    <div className="Staffoverlay" onClick={onClose}>
      <div className="createStaffModal" onClick={(e) => e.stopPropagation()}>
        <div className="modalHeader">
          <h2 className="modalTitle">{isEditMode ? "Edit Staff" : "Create Staff"}</h2>
          <button
            type="button"
            className="closeIconButton"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FaTimes />
          </button>
        </div>

        {error && (
          <p className="fieldError" style={{ textAlign: "center", marginTop: 8 }}>
            {typeof error === "string" ? error : "Something went wrong. Please try again."}
          </p>
        )}

        {/* image upload */}
        <div className="photoSection">
          <p className="photoLabel">Profile Photo</p>

          {/* Hidden File Input */}
          <input
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            ref={fileInputRef}
            onChange={handleImageUpload}
            hidden
          />

          <div className="photoCircleWrap">
            <div className="photoCircle">
              {profileImage ? (
                <img src={profileImage} alt="Profile" />
              ) : (
                <FaUser className="photoPlaceholderIcon" />
              )}
            </div>

            <button
              type="button"
              className="editPhotoButton"
              aria-label="Upload photo"
              onClick={() => fileInputRef.current.click()}
            >
              <FaPencilAlt />
            </button>

            <button
              type="button"
              className="removePhotoButton"
              aria-label="Remove photo"
              onClick={handleRemoveImage}
              disabled={!profileImage}
            >
              <FaTimes />
            </button>
          </div>

          <p className="photoHint">
            Allowed file types: png, jpg, jpeg, webp.
          </p>
        </div>

        <div className="staffFormGrid">
          <div className="fieldGroup">
            <label className="fieldLabel">
              Name <span className="required">*</span>
            </label>
            <input
              type="text"
              className="fieldInput"
              placeholder="Name"
              name="name"
              value={formData.name}
              onChange={handleChange}
            />
            {formErrors.name && <p className="fieldError">{formErrors.name}</p>}
          </div>

          <div className="fieldGroup">
            <label className="fieldLabel">
              Role <span className="required">*</span>
            </label>
            <select
              className="fieldSelect"
              value={formData.role}
              name="role"
              onChange={handleChange}
            >
              <option value="" disabled>
                {roleLoading ? "Loading roles..." : "Select a role"}
              </option>
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {formErrors.role && <p className="fieldError">{formErrors.role}</p>}
            {roleLoadError && <p className="fieldError">{roleLoadError}</p>}
          </div>

          <div className="fieldGroup">
            <label className="fieldLabel">
              Mobile no <span className="required">*</span>
            </label>
            <input
              type="text"
              className="fieldInput"
              name="mobile"
              placeholder="Mobile Number (91 optional)"
              value={formData.mobile}
              onChange={handleChange}
            />
            {formErrors.mobile && <p className="fieldError">{formErrors.mobile}</p>}
          </div>

          <div className="fieldGroup">
            <label className="fieldLabel">Email ( Optional )</label>
            <input
              type="email"
              name="email"
              className="fieldInput"
              autoComplete="off"
              placeholder="email@email.com"
              value={formData.email}
              onChange={handleChange}
            />
            {formErrors.email && <p className="fieldError">{formErrors.email}</p>}
          </div>

          <div className="fieldGroup">
            <label className="fieldLabel">
              Password {!isEditMode && <span className="required">*</span>}
            </label>
            <div className="fieldInputWrap">
              <input
                type={showPassword ? "text" : "password"}
                data-no-autocap="true"
                className="fieldInput"
                name="password"
                autoComplete="new-password"
                placeholder="Password"
                value={formData.password}
                onChange={handleChange}
              />
              <button
                type="button"
                className="fieldPasswordToggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
              </button>
            </div>
            {formErrors.password && <p className="fieldError">{formErrors.password}</p>}
          </div>

          <div className="fieldGroup">
            <label className="fieldLabel">
              Confirm Password {!isEditMode && <span className="required">*</span>}
            </label>
            <div className="fieldInputWrap">
              <input
                type={showConfirmPassword ? "text" : "password"}
                data-no-autocap="true"
                className="fieldInput"
                name="confirmPassword"
                placeholder="Confirm Password"
                value={formData.confirmPassword}
                onChange={handleChange}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="fieldPasswordToggle"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <HiOutlineEyeOff /> : <HiOutlineEye />}
              </button>
            </div>
            {formErrors.confirmPassword && (
              <p className="fieldError">{formErrors.confirmPassword}</p>
            )}
          </div>
        </div>

        <div className="modalFooter">
          <button type="button" className="modalCloseButton" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button
            type="button"
            className="modalCreateButton"
            onClick={handleSubmit}
            disabled={loading || roleLoading || roleOptions.length === 0}
          >
            {loading ? "Saving..." : isEditMode ? "Save" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
