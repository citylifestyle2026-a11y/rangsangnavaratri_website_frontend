import { useEffect, useState } from "react";
import { FaTimes } from "react-icons/fa";
import { getPermissionsApi } from "../services/permissionService";
import { createRoleApi, updateRoleApi } from "../services/roleService";
import { getApiErrorMessage } from "../utilits/apiError";
import { showError } from "../utilits/toast";
import { permissionLabel } from "../utilits/permissions";
import "../assets/CSS/CreateRoleModal.css";

// Add / Edit Role. The permission list comes from the Permissions page data,
// so a permission created there shows up here automatically.
export default function CreateRoleModal({
  onClose,
  onSaved,
  isEditMode = false,
  selectedRole = null,
}) {
  const [name, setName] = useState(selectedRole?.name || "");
  const [allPermissions, setAllPermissions] = useState([]);
  const [selectedIds, setSelectedIds] = useState(
    (selectedRole?.permissions || []).map((p) => (typeof p === "string" ? p : p._id))
  );
  const [loadingPermissions, setLoadingPermissions] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await getPermissionsApi({ page: 1, limit: 1000 });
        if (active) setAllPermissions(res.permissions || []);
      } catch (err) {
        if (active) setLoadError(getApiErrorMessage(err, "Failed to load permissions."));
      } finally {
        if (active) setLoadingPermissions(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const allChecked =
    allPermissions.length > 0 && allPermissions.every((p) => selectedIds.includes(p._id));

  const toggleAll = () => {
    setSelectedIds(allChecked ? [] : allPermissions.map((p) => p._id));
    setErrors((prev) => ({ ...prev, permissions: "" }));
  };

  const togglePermission = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    setErrors((prev) => ({ ...prev, permissions: "" }));
  };

  const handleSubmit = async () => {
    if (saving) return;

    const nextErrors = {};
    if (!name.trim()) nextErrors.name = "Role name is required.";
    if (selectedIds.length === 0) nextErrors.permissions = "Select at least one permission.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const payload = { name: name.trim(), permissions: selectedIds };
      if (isEditMode) {
        await updateRoleApi(selectedRole._id, payload);
      } else {
        await createRoleApi(payload);
      }
      // The page shows the success pop-up
      onSaved({ name: payload.name, isEdit: isEditMode });
    } catch (err) {
      const message = getApiErrorMessage(err, "Failed to save role.");
      setErrors((prev) => ({ ...prev, name: message }));
      showError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="roleModalOverlay" onClick={onClose}>
      <div
        className="roleModalContainer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="roleModalTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="roleModalHeader">
          <h2 className="roleModalTitle" id="roleModalTitle">
            {isEditMode ? "Edit Role" : "Add Role"}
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
            <label className="roleModalLabel" htmlFor="roleModalName">
              Role <span className="roleModalRequired">*</span>
            </label>
            <input
              id="roleModalName"
              type="text"
              className="roleModalInput"
              placeholder="Name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: "" }));
              }}
            />
            {errors.name && <span className="roleModalError">{errors.name}</span>}
          </div>

          <div className="roleModalFieldGroup">
            <span className="roleModalLabel">
              Permission <span className="roleModalRequired">*</span>
            </span>

            {loadingPermissions && <p className="roleModalHint">Loading permissions...</p>}
            {loadError && <p className="roleModalError">{loadError}</p>}

            {!loadingPermissions && !loadError && allPermissions.length === 0 && (
              <p className="roleModalHint">
                No permissions yet. Create permissions first from the Permission page.
              </p>
            )}

            {allPermissions.length > 0 && (
              <>
                <div className="roleModalCheckAllRow">
                  <input
                    type="checkbox"
                    className="roleModalCheckbox"
                    id="roleModalCheckAll"
                    checked={allChecked}
                    onChange={toggleAll}
                  />
                  <label htmlFor="roleModalCheckAll" className="roleModalCheckAllLabel">
                    Check all
                  </label>
                </div>

                <div className="roleModalGrid">
                  {allPermissions.map((permission) => (
                    <div className="roleModalPermissionItem" key={permission._id}>
                      <input
                        type="checkbox"
                        className="roleModalCheckbox"
                        id={`roleModalPerm-${permission._id}`}
                        checked={selectedIds.includes(permission._id)}
                        onChange={() => togglePermission(permission._id)}
                      />
                      <label
                        htmlFor={`roleModalPerm-${permission._id}`}
                        className="roleModalPermissionLabel"
                      >
                        {permissionLabel(permission.name)}
                      </label>
                    </div>
                  ))}
                </div>
              </>
            )}

            {errors.permissions && (
              <span className="roleModalError">{errors.permissions}</span>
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
