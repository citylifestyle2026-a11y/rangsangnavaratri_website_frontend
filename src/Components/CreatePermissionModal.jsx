import { useEffect, useState } from "react";
import { FaTimes } from "react-icons/fa";
import { createPermissionApi, updatePermissionApi } from "../services/permissionService";
import { getApiErrorMessage } from "../utilits/apiError";
import { showError } from "../utilits/toast";
import "../assets/CSS/CreateRoleModal.css";

// Add / Edit Permission. Uses the same modal look as Add Role.
export default function CreatePermissionModal({
  onClose,
  onSaved,
  isEditMode = false,
  selectedPermission = null,
}) {
  const [name, setName] = useState(selectedPermission?.name || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async () => {
    if (saving) return;
    if (!name.trim()) {
      setError("Permission name is required.");
      return;
    }

    setSaving(true);
    try {
      if (isEditMode) {
        await updatePermissionApi(selectedPermission._id, { name: name.trim() });
      } else {
        await createPermissionApi({ name: name.trim() });
      }
      // The page shows the success pop-up
      onSaved({ name: name.trim(), isEdit: isEditMode });
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to save permission.");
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
        aria-labelledby="permissionModalTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="roleModalHeader">
          <h2 className="roleModalTitle" id="permissionModalTitle">
            {isEditMode ? "Edit Permission" : "Add Permission"}
          </h2>
          <button
            type="button"
            className="roleModalCloseIconButton"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FaTimes />
          </button>
        </div>

        <div className="roleModalBody">
          <div className="roleModalFieldGroup">
            <label className="roleModalLabel" htmlFor="permissionName">
              Permission <span className="roleModalRequired">*</span>
            </label>
            <input
              id="permissionName"
              type="text"
              className="roleModalInput"
              placeholder="Name"
              value={name}
              autoFocus
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSubmit();
              }}
            />
            {error && <span className="roleModalError">{error}</span>}
            {isEditMode && selectedPermission?.isSystem && (
              <p className="roleModalHint">
                The app itself uses this permission. Renaming it can lock people out of
                a screen (for example Entry Report or QR scan).
              </p>
            )}
          </div>
        </div>

        <div className="roleModalFooter">
          <button type="button" className="roleModalCloseButton" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="roleModalCreateButton"
            onClick={handleSubmit}
            disabled={saving}
          >
            {saving ? "Saving..." : isEditMode ? "Update" : "Create"}
          </button>
        </div>
      </div>
    </div>
  );
}
