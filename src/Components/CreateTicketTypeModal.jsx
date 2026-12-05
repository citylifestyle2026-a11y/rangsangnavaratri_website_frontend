import React, { useState, useEffect, useRef } from "react";
import "../assets/CSS/CreateTicketTypeModal.css";
import { useDispatch, useSelector } from "react-redux";
import { createTicketType, updateTicketType, getAllTicketTypes } from "../redux/ticketType/ticketTypeThunk";
import { clearTicketTypeState } from "../redux/ticketType/ticketTypeSlice";
import { Link } from "react-router-dom";
import { getTicketTypeEventsApi } from "../services/ticketTypeService";
import MultipleDatePicker from "../Components/MultipleDatePicker";
import { showSuccess, showError } from "../utilits/toast";

const resolveTicketImage = (image, imagePublicId) => {
  const apiBase = import.meta.env.VITE_API_BASE_URL || "";
  const backendBase = apiBase.replace(/\/api\/?$/, "").replace(/\/+$/, "");
  const publicIdPath = typeof imagePublicId === "string"
    ? imagePublicId.replace(/^\/+/, "")
    : "";
  if (publicIdPath.startsWith("ticket-types/")) {
    return `${backendBase}/uploads/${publicIdPath}`;
  }
  if (!image || typeof image !== "string") return "";
  if (/^https?:\/\//i.test(image)) return image;
  return `${backendBase}/${image.replace(/^\/+/, "")}`;
};

// Event timestamps and today's cutoff use the venue's calendar day.
const venueDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
});

// Extracts a plain "YYYY-MM-DD" calendar date from either an ISO date
// string from the API (e.g. "2026-08-11T00:00:00.000Z") or a Date instance
// from the calendar (react-day-picker represents a selected day as a
// *local*-midnight Date). These two need different handling:
// - ISO strings are sliced directly — never routed through `new Date()` +
//   getters, since that conversion can shift the date by a day depending
//   on the viewer's timezone offset relative to UTC.
// - Date instances use LOCAL getters (not UTC) — they already represent
//   the exact local calendar day the user clicked, so converting via UTC
//   getters would shift it backward for timezones ahead of UTC (e.g. IST).
const toDateOnlyString = (value) => {
  if (!value) return null;

  if (typeof value === "string") {
    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    return toDateOnlyString(parsed);
  }

  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// "YYYY-MM-DD" -> a local-midnight Date instance, matching how
// react-day-picker represents calendar days internally, so range bounds
// passed into it are never off by a timezone conversion.
const parseDateOnlyToLocalDate = (dateOnly) => {
  if (!dateOnly) return null;
  const [y, m, d] = dateOnly.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// "YYYY-MM-DD" -> "DD-MM-YYYY" for user-facing messages.
const formatDisplayDate = (dateOnly) => {
  if (!dateOnly) return "";
  const [y, m, d] = dateOnly.split("-");
  return `${d}-${m}-${y}`;
};

const CreateTicketTypeModal = ({
  isOpen = true,
  onClose = () => { },
  eventId = null,
  eventName,
  isEditMode = false,
  selectedTicketType = null,
  currentPage = 1,
  rowsPerPage = 10,
  search = "",
}) => {
  const dispatch = useDispatch();

  const { error } = useSelector((state) => state.ticketType);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);
  const modalSession = useRef(0);

  useEffect(() => {
    if (!isOpen) return;
    const session = ++modalSession.current;
    return () => { if (modalSession.current === session) modalSession.current++; };
  }, [isOpen]);

  const [formData, setFormData] = useState({
    ticketName: "",
    allowDayCount: "",
    amount: "",
    allowDates: [],
    availableCount: "",
    description: "",
  });

  const [formErrors, setFormErrors] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!imageFile) return;
    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);


  const [dateRange, setDateRange] = useState(null);
  const [dateRangeError, setDateRangeError] = useState("");
  const [dateRangeAttempt, setDateRangeAttempt] = useState(0);

  useEffect(() => {
    if (!isOpen || !eventId) return;
    let active = true;
    setDateRange(null);
    setDateRangeError("");
    getTicketTypeEventsApi().then(({ events }) => {
      const event = events?.find(item => item._id === eventId);
      if (!event) throw new Error("Event dates are not available.");
      if (active) setDateRange(event);
    }).catch(() => {
      if (active) setDateRangeError("Could not load event dates.");
    });
    return () => { active = false; };
  }, [isOpen, eventId, dateRangeAttempt]);

  const eventStartDate = dateRange?.startDateTime;
  const eventEndDate = dateRange?.endDateTime;
  const eventDatesLoading = !dateRange && !dateRangeError;


  // ================= EVENT DATE RANGE (for Allow Dates) =================
  const eventStartDateOnly = eventStartDate && venueDay.format(new Date(eventStartDate));
  const eventEndDateOnly = eventEndDate && venueDay.format(new Date(eventEndDate));
  const hasValidEventRange = Boolean(eventStartDateOnly && eventEndDateOnly);

  // Local-midnight Date instances for the calendar's native min/max
  // disabling — react-day-picker's `disabled` matcher expects real Date
  // objects, and these must be local-midnight to match how it represents
  // the dates the user actually clicks (see MultipleDatePicker.jsx).
  const today = venueDay.format(new Date());
  const firstSelectableDay = eventStartDateOnly > today ? eventStartDateOnly : today;
  const eventStartDateObj = parseDateOnlyToLocalDate(firstSelectableDay);
  const eventEndDateObj = parseDateOnlyToLocalDate(eventEndDateOnly);

  const savedDays = new Set(isEditMode ? selectedTicketType?.allowDates?.map(toDateOnlyString) : []);

  const eventRangeErrorMessage = eventDatesLoading
    ? "Loading event dates..."
    : hasValidEventRange
      ? `Allow Dates must be between ${formatDisplayDate(eventStartDateOnly)} and ${formatDisplayDate(eventEndDateOnly)}.`
      : "Event dates are not available.";

  // ================= PREFILL ON EDIT / CLEAR ON ADD =================
  // `isOpen` is a dependency on purpose: this component stays mounted while
  // the modal is closed (it just returns null), so its useState values
  // would otherwise survive — after creating a ticket type (or pressing
  // Close) the next "Create Ticket Type" opened with the old values still
  // filled in. Re-running on open/close gives Add a blank form every time
  // and Edit a fresh prefill from the selected ticket type.
  useEffect(() => {
    if (isEditMode && selectedTicketType) {
      setFormData({
        ticketName: selectedTicketType.ticketName ?? "",
        // `??` (not `||`) so a legitimate 0 value is prefilled as 0
        // instead of being wiped to an empty string — `0 || ""` evaluates
        // to "" since 0 is falsy, which is wrong here.
        allowDayCount: selectedTicketType.allowDayCount ?? "",
        amount: selectedTicketType.amount ?? "",
        // API returns allowDates as ISO date strings, but the calendar
        // (react-day-picker + date-fns `format`) needs real local-midnight
        // Date instances to recognize them as "selected" and to format
        // them — passing the raw strings through left the picker showing
        // no selection and could throw inside date-fns' format(). Reuse
        // the same string->local-Date conversion used everywhere else in
        // this file so it matches exactly how newly-picked dates are
        // represented.
        allowDates: (selectedTicketType.allowDates || [])
          .map((d) => parseDateOnlyToLocalDate(toDateOnlyString(d)))
          .filter(Boolean),
        availableCount: selectedTicketType.availableCount ?? "",
        description: selectedTicketType.description ?? "",
      });
    } else {
      setFormData({
        ticketName: "",
        allowDayCount: "",
        amount: "",
        allowDates: [],
        availableCount: "",
        description: "",
      });
    }
    setFormErrors({});
    setSaving(false);
    setImageFile(null);
    setRemoveImage(false);
    setPreviewUrl("");
  }, [isEditMode, selectedTicketType, isOpen]);

  const handleAllowDatesChange = (allowDates) => {
    const updated = { ...formData, allowDates };
    setFormData(updated);
    setFormErrors(prev => ({ ...prev, allowDates: getAllowDatesError(updated) }));
  };

  const getAllowDatesError = ({ allowDates, allowDayCount }) => {
    if (!allowDates.length) return "Please select at least one date";
    if (Number(allowDayCount) !== allowDates.length) return "Allow Day Count must match selected dates";
    const added = allowDates.map(toDateOnlyString).filter(day => !savedDays.has(day));
    if (added.some(day => day < venueDay.format(new Date()))) {
      return "Allow Dates cannot include a new date that has already passed";
    }
    if (added.some(day => !hasValidEventRange || day < eventStartDateOnly || day > eventEndDateOnly)) {
      return eventRangeErrorMessage;
    }
    return "";
  };

  const getFieldError = (name, data) => {
    switch (name) {
      case "ticketName":
        return !data.ticketName.trim() ? "Ticket name is required" : "";
      case "allowDayCount":
        // `data.allowDayCount === ""` (not `!data.allowDayCount`) so a
        // valid 0 isn't flagged as missing — only an actually-empty field
        // is "required".
        if (data.allowDayCount === "" || data.allowDayCount === null || data.allowDayCount === undefined)
          return "Allow day count is required";
        return Number.isInteger(Number(data.allowDayCount)) && Number(data.allowDayCount) >= 1
          ? "" : "Allow day count must be a positive whole number";
      case "allowDates":
        return getAllowDatesError(data);
      case "amount":
        if (data.amount === "" || data.amount === null || data.amount === undefined)
          return "Amount is required";
        return Number(data.amount) < 0 ? "Amount cannot be negative" : "";
      case "availableCount":
        return (data.availableCount === "" || data.availableCount === null || data.availableCount === undefined)
          ? "Available count is required"
          : "";
      case "description":
        return !data.description.trim() ? "Description is required" : "";
      default:
        return "";
    }
  };

  // ================= HANDLE FIELD CHANGE (LIVE VALIDATION) =================
  const handleChange = (e) => {
    const { name, value } = e.target;
    const updated = { ...formData, [name]: value };

    setFormData(updated);

    setFormErrors((prev) => {
      const next = { ...prev, [name]: getFieldError(name, updated) };

      // Allow Day Count and Allow Dates validate against each other, so
      // changing Allow Day Count must immediately re-check Allow Dates'
      // error too, not just Allow Day Count's own error.
      if (name === "allowDayCount") {
        next.allowDates = getAllowDatesError(updated);
      }

      return next;
    });
  };

  // ================= VALIDATION (FINAL SUBMIT) =================
  const validate = () => {
    const errors = {
      ticketName: getFieldError("ticketName", formData),
      allowDayCount: getFieldError("allowDayCount", formData),
      allowDates: getFieldError("allowDates", formData),
      amount: getFieldError("amount", formData),
      availableCount: getFieldError("availableCount", formData),
      description: getFieldError("description", formData),
    };

    Object.keys(errors).forEach((key) => {
      if (!errors[key]) delete errors[key];
    });

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ================= HANDLE SUBMIT (CREATE / UPDATE) =================
  const handleSubmit = async () => {
    if (saving || !hasValidEventRange || eventDatesLoading || !validate()) return;

    const payload = {
      eventId: selectedTicketType?.eventId || eventId,
      ticketName: formData.ticketName,
      allowDayCount: Number(formData.allowDayCount),
      amount: Number(formData.amount),
      // formData.allowDates holds raw Date objects from MultipleDatePicker
      // (react-day-picker), NOT strings. Sending Date objects straight
      // into a JSON request body is the actual bug: JSON.stringify calls
      // Date.prototype.toJSON(), which is UTC-based, so a local midnight
      // Date in a timezone ahead of UTC (e.g. IST, UTC+5:30) silently
      // shifts back to the *previous* day once it hits the backend —
      // pick 10th, and 9th gets saved. Converting with toDateOnlyString
      // (local getters, not toISOString) locks in the calendar day the
      // user actually clicked before it ever reaches JSON.stringify.
      allowDates: formData.allowDates.map(toDateOnlyString).filter(Boolean),
      availableCount: Number(formData.availableCount),
      description: formData.description,
    };

    if (imageFile) payload.image = imageFile;
    if (removeImage) payload.removeImage = true;
    const session = modalSession.current;
    setSaving(true);
    try {
      const action = isEditMode && selectedTicketType?._id
        ? updateTicketType({ id: selectedTicketType._id, data: payload })
        : createTicketType(payload);
      await dispatch(action).unwrap();
      if (modalSession.current !== session) return;
      showSuccess(isEditMode ? "Ticket type updated successfully" : "Ticket type created successfully");
      dispatch(getAllTicketTypes({ eventId, page: currentPage, limit: rowsPerPage, search }));
      dispatch(clearTicketTypeState());
      onClose();
    } catch {
      // The slice exposes the request error inside the modal.
    } finally {
      if (modalSession.current === session) setSaving(false);
    }
  };

  // ================= ERROR HANDLING =================
  useEffect(() => {
    if (error) {
      showError(error);
    }
  }, [error]);

  // ================= RESET STATE ON CLOSE =================
  const handleClose = () => {
    dispatch(clearTicketTypeState());
    setFormErrors({});
    onClose();
  };

  if (!isOpen) return null;

  const modalTitle = isEditMode ? "Edit Ticket Type" : "Add Ticket Type";
  const submitLabel = isEditMode ? "Save" : "Create";

  return (
    <div className="ticketTypeCreate-overlay">
      <div
        className="ticketTypeCreate-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-type-modal-title"
        key={selectedTicketType ? selectedTicketType._id : "new"}
      >
        <div className="ticketTypeCreate-header">
          <h2 className="ticketTypeCreate-title" id="ticket-type-modal-title">
            {modalTitle} <span className="ticketTypeCreate-eventName">({eventName})</span>
          </h2>
          <button
            type="button"
            className="ticketTypeCreate-closeIcon"
            onClick={handleClose}
            aria-label="Close"
          >
            &#10005;
          </button>
        </div>

        <div className="ticketTypeCreate-body">
          {error && <p className="ticketTypeCreate-error">{error}</p>}

          <div className="ticketTypeCreate-field">
            <label className="ticketTypeCreate-label">
              Ticket Name <span className="ticketTypeCreate-required">*</span>
            </label>
            <input
              type="text"
              name="ticketName"
              value={formData.ticketName}
              onChange={handleChange}
              className="ticketTypeCreate-input"
              placeholder="Ticket Name"
            />
            {formErrors.ticketName && (
              <span className="ticketTypeCreate-fieldError">{formErrors.ticketName}</span>
            )}
          </div>

          <div className="ticketTypeCreate-row">
            <div className="ticketTypeCreate-field ticketTypeCreate-fieldHalf">
              <label className="ticketTypeCreate-label">
                Allow Day count <span className="ticketTypeCreate-required">*</span>
              </label>
              <input
                type="number"
                name="allowDayCount"
                value={formData.allowDayCount}
                onChange={handleChange}
                className="ticketTypeCreate-input"
                placeholder="Allow Day Count"
                min="1"
              />
              {formErrors.allowDayCount && (
                <span className="ticketTypeCreate-fieldError">{formErrors.allowDayCount}</span>
              )}
            </div>

            <div className="ticketTypeCreate-field ticketTypeCreate-fieldHalf">
              <label className="ticketTypeCreate-label">
                Amount <span className="ticketTypeCreate-required">*</span>
              </label>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                className="ticketTypeCreate-input"
                placeholder="Amount"
                min="0"
              />
              {formErrors.amount && (
                <span className="ticketTypeCreate-fieldError">{formErrors.amount}</span>
              )}
            </div>
          </div>
          {/* date */}
          <div className="ticketTypeCreate-field">
            <label className="ticketTypeCreate-label">
              Allow Date <span className="ticketTypeCreate-required">*</span>
            </label>

            <MultipleDatePicker
              value={formData.allowDates}
              onChange={handleAllowDatesChange}
              minDate={eventStartDateObj}
              maxDate={eventEndDateObj}
              disabled={!hasValidEventRange}
            />

            {dateRangeError && <p role="alert">{dateRangeError} <button type="button" onClick={() => setDateRangeAttempt(n => n + 1)}>Retry</button></p>}
            {hasValidEventRange && <p className="ticketTypeCreate-dateHelp">
              New dates are available from {formatDisplayDate(firstSelectableDay)} to {formatDisplayDate(eventEndDateOnly)}.
              {eventEndDateOnly <= today && <> To select later dates, extend the event end date. <Link to="/create-event" state={{ eventId }}>Edit event</Link></>}
            </p>}
            {formErrors.allowDates && (
              <span className="ticketTypeCreate-fieldError">
                {formErrors.allowDates}
              </span>
            )}
          </div>

          <div className="ticketTypeCreate-field">
            <label className="ticketTypeCreate-label">
              Available Count <span className="ticketTypeCreate-required">*</span>
            </label>
            <input
              type="number"
              name="availableCount"
              value={formData.availableCount}
              onChange={handleChange}
              className="ticketTypeCreate-input"
              placeholder="Available Count"
            />
            {formErrors.availableCount && (
              <span className="ticketTypeCreate-fieldError">{formErrors.availableCount}</span>
            )}
          </div>

          <div className="ticketTypeCreate-field">
            <label className="ticketTypeCreate-label" htmlFor="ticket-image">Ticket Image</label>
            <div className="ticketTypeCreate-upload">
            <input ref={fileInputRef} id="ticket-image" className="ticketTypeCreate-fileInput" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
                  setFormErrors(prev => ({ ...prev, image: "Choose a JPG, PNG or WEBP image up to 5 MB." }));
                  return;
                }
                setImageFile(file);
                setRemoveImage(false);
                setFormErrors(prev => ({ ...prev, image: "" }));
              }} />
            {(imageFile ? previewUrl : !removeImage && selectedTicketType?.image) &&
              <img className="ticketTypeCreate-imagePreview" src={imageFile ? previewUrl : resolveTicketImage(selectedTicketType.image, selectedTicketType.imagePublicId)} alt="Ticket preview" />}
            <div className="ticketTypeCreate-uploadDetails">
              <span className="ticketTypeCreate-uploadTitle">{imageFile?.name || (selectedTicketType?.image && !removeImage ? "Current ticket image" : "No image selected")}</span>
              <span className="ticketTypeCreate-uploadHint">JPG, PNG or WEBP ? Up to 5 MB</span>
              <div className="ticketTypeCreate-uploadActions">
                <button type="button" className="ticketTypeCreate-uploadButton" onClick={() => fileInputRef.current?.click()}>{imageFile || (selectedTicketType?.image && !removeImage) ? "Replace image" : "Choose image"}</button>
            {(imageFile || (selectedTicketType?.image && !removeImage)) &&
              <button type="button" className="ticketTypeCreate-removeImage" onClick={() => {
                setImageFile(null);
                setRemoveImage(Boolean(selectedTicketType?.image));
                setFormErrors(prev => ({ ...prev, image: "" }));
              }}>Remove</button>}
              </div>
            </div>
            </div>
            {formErrors.image && <span className="ticketTypeCreate-fieldError">{formErrors.image}</span>}
          </div>

          <div className="ticketTypeCreate-field">
            <label className="ticketTypeCreate-label">
              Description <span className="ticketTypeCreate-required">*</span>
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              className="ticketTypeCreate-textarea"
              rows={4}
              placeholder="Description"
            />
            {formErrors.description && (
              <span className="ticketTypeCreate-fieldError">{formErrors.description}</span>
            )}
          </div>
        </div>

        <div className="ticketTypeCreate-footer">
          <button
            type="button"
            className="ticketTypeCreate-closeBtn"
            onClick={handleClose}
          >
            Close
          </button>
          <button
            type="button"
            className="ticketTypeCreate-createBtn"
            onClick={handleSubmit}
            disabled={saving || !hasValidEventRange || eventDatesLoading}
          >
            {saving ? (isEditMode ? "Saving..." : "Creating...") : submitLabel}
          </button>
        </div>
      </div>
    </div >
  );
};

export default CreateTicketTypeModal;
