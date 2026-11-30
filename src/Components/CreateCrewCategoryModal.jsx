import { useState } from "react";
import { FaTimes } from "react-icons/fa";
import { createCrewCategoryApi, updateCrewCategoryApi } from "../services/crewCategoryService";
import { getApiErrorMessage } from "../utilits/apiError";
import { showError } from "../utilits/toast";
import "../assets/CSS/CreateRoleModal.css";
import "../assets/CSS/Crew.css";

// Add / Edit Crew Category
export default function CreateCrewCategoryModal({
  onClose,
  onSaved,
  isEditMode = false,
  selectedCategory = null,
}) {
  const [name, setName] = useState(selectedCategory?.name || "");
  const [description, setDescription] = useState(selectedCategory?.description || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (saving) return;

    if (!name.trim()) {
      setError("Name is required.");
      return;
    }

    setSaving(true);
    try {
      const payload = { name: name.trim(), description: description.trim() };
      if (isEditMode) {
        await updateCrewCategoryApi(selectedCategory._id, payload);
      } else {
        await createCrewCategoryApi(payload);
      }
      onSaved({ name: payload.name, isEdit: isEditMode });
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to save Crew Category.");
      setError(message);
      showError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="roleModalOverlay" onClick={onClose}>
      <div
        className="roleModalContainer roleModalContainer--small"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="roleModalHeader">
          <h2 className="roleModalTitle">{isEditMode ? "Edit Crew Category" : "Create Crew Category"}</h2>
          <button type="button" className="roleModalCloseIconButton" onClick={onClose} aria-label="Close modal">
            <FaTimes />
          </button>
        </div>

        <div className="roleModalBody">
          <div className="roleModalFieldGroup">
            <label className="roleModalLabel" htmlFor="crewCategoryName">
              Name <span className="roleModalRequired">*</span>
            </label>
            <input
              id="crewCategoryName"
              type="text"
              className={`roleModalInput ${error ? "roleModalInputError" : ""}`}
              placeholder="Category Name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
            />
            {error && <span className="roleModalError">{error}</span>}
          </div>

          <div className="roleModalFieldGroup">
            <label className="roleModalLabel" htmlFor="crewCategoryDescription">Description</label>
            <textarea
              id="crewCategoryDescription"
              className="roleModalInput"
              placeholder="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        <div className="roleModalFooter">
          <button type="button" className="roleModalCloseButton" onClick={onClose}>Cancel</button>
          <button type="button" className="roleModalCreateButton" onClick={handleSubmit} disabled={saving}>
            {saving ? "Saving..." : isEditMode ? "Update" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
