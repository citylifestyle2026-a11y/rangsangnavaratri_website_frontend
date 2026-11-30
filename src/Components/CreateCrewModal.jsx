import { useEffect, useState } from "react";
import { FaTimes } from "react-icons/fa";
import useEventOptions from "../hooks/UseeventOptions";
import { getCrewCategoriesApi } from "../services/crewCategoryService";
import { createCrewApi, updateCrewApi } from "../services/crewService";
import { getApiErrorMessage } from "../utilits/apiError";
import { showError } from "../utilits/toast";
import "../assets/CSS/CreateRoleModal.css";
import "../assets/CSS/Crew.css";

const idOf = (value) => (value && typeof value === "object" ? value._id : value) || "";

// Add / Edit Crew Member.
// Fields: Event, Crew Category (required), Qty, Name, Mobile Number,
// Email Id (optional), Description.
export default function CreateCrewModal({
  onClose,
  onSaved,
  isEditMode = false,
  selectedCrew = null,
}) {
  const { events, loading: loadingEvents } = useEventOptions();

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  const [form, setForm] = useState({
    eventId: idOf(selectedCrew?.eventId),
    crewCategoryId: idOf(selectedCrew?.crewCategoryId),
    quantity: selectedCrew?.quantity ?? "",
    name: selectedCrew?.name || "",
    mobileNumber: selectedCrew?.mobileNumber || "",
    email: selectedCrew?.email || "",
    description: selectedCrew?.description || "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getCrewCategoriesApi({ page: 1, limit: 1000 });
        if (active) setCategories(res.categories || []);
      } catch (err) {
        if (active) showError(getApiErrorMessage(err, "Failed to load Crew Categories."));
      } finally {
        if (active) setLoadingCategories(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const validate = () => {
    const next = {};
    if (!form.eventId) next.eventId = "Event is required.";
    if (!form.crewCategoryId) next.crewCategoryId = "Crew Category is required.";
    if (!(Number.isInteger(Number(form.quantity)) && Number(form.quantity) >= 1)) {
      next.quantity = "Qty must be 1 or more.";
    }
    if (!form.name.trim()) next.name = "Name is required.";
    if (!/^[0-9]{10}$/.test(form.mobileNumber.trim())) next.mobileNumber = "Enter a valid 10-digit mobile number.";
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Email Id is not valid.";
    if (!form.description.trim()) next.description = "Description is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (saving || !validate()) return;

    setSaving(true);
    try {
      const payload = {
        eventId: form.eventId,
        crewCategoryId: form.crewCategoryId,
        quantity: Number(form.quantity),
        name: form.name.trim(),
        mobileNumber: form.mobileNumber.trim(),
        email: form.email.trim(),
        description: form.description.trim(),
      };
      if (isEditMode) {
        await updateCrewApi(selectedCrew._id, payload);
      } else {
        await createCrewApi(payload);
      }
      onSaved({ name: payload.name, isEdit: isEditMode });
    } catch (err) {
      showError(getApiErrorMessage(err, "Failed to save Crew Member."));
    } finally {
      setSaving(false);
    }
  };

  const field = (key, label, required, input) => (
    <div className="roleModalFieldGroup">
      <label className="roleModalLabel" htmlFor={`crew_${key}`}>
        {label} {required && <span className="roleModalRequired">*</span>}
      </label>
      {input}
      {errors[key] && <span className="roleModalError">{errors[key]}</span>}
    </div>
  );

  const cls = (key) => `roleModalInput ${errors[key] ? "roleModalInputError" : ""}`;

  return (
    <div className="roleModalOverlay" onClick={onClose}>
      <div
        className="roleModalContainer"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="roleModalHeader">
          <h2 className="roleModalTitle">{isEditMode ? "Edit Crew Member" : "Add Crew Member"}</h2>
          <button type="button" className="roleModalCloseIconButton" onClick={onClose} aria-label="Close modal">
            <FaTimes />
          </button>
        </div>

        <div className="roleModalBody">
          <div className="crewModal__row">
            {field("eventId", "Event", true,
              <select
                id="crew_eventId"
                className={cls("eventId")}
                value={form.eventId}
                onChange={(e) => setField("eventId", e.target.value)}
              >
                <option value="">{loadingEvents ? "Loading events..." : "select an option"}</option>
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>{ev.title}</option>
                ))}
              </select>
            )}

            {field("crewCategoryId", "Crew Category", true,
              <select
                id="crew_crewCategoryId"
                className={cls("crewCategoryId")}
                value={form.crewCategoryId}
                onChange={(e) => setField("crewCategoryId", e.target.value)}
              >
                <option value="">{loadingCategories ? "Loading categories..." : "select an option"}</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            )}
          </div>

          <div className="crewModal__row">
            {field("quantity", "Qty", true,
              <input
                id="crew_quantity"
                type="number"
                min="1"
                className={cls("quantity")}
                placeholder="Qty"
                value={form.quantity}
                onChange={(e) => setField("quantity", e.target.value)}
              />
            )}

            {field("name", "Name", true,
              <input
                id="crew_name"
                type="text"
                className={cls("name")}
                placeholder="Name"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
              />
            )}
          </div>

          <div className="crewModal__row">
            {field("mobileNumber", "Mobile Number", true,
              <input
                id="crew_mobileNumber"
                type="text"
                inputMode="numeric"
                maxLength={10}
                className={cls("mobileNumber")}
                placeholder="Mobile Number"
                value={form.mobileNumber}
                onChange={(e) => setField("mobileNumber", e.target.value.replace(/\D/g, ""))}
              />
            )}

            {field("email", "Email Id", false,
              <input
                id="crew_email"
                type="email"
                className={cls("email")}
                placeholder="Email Id"
                value={form.email}
                onChange={(e) => setField("email", e.target.value)}
              />
            )}
          </div>

          {field("description", "Description", true,
            <textarea
              id="crew_description"
              className={cls("description")}
              placeholder="Description"
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
            />
          )}
        </div>

        <div className="roleModalFooter">
          <button type="button" className="roleModalCloseButton" onClick={onClose}>Close</button>
          <button type="button" className="roleModalCreateButton" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : isEditMode ? "Update" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
