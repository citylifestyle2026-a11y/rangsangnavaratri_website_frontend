import { useEffect } from "react";
import { FaTimes } from "react-icons/fa";
import "../assets/CSS/PermissionModal.css";

// Read-only list of what a role can do ("All Permission Role admin").
export default function PermissionModal({ role, isAll = false, onClose }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!role) return null;

  const permissionList = (role.permissions || []).map((p) =>
    typeof p === "string" ? p : p.name
  );
  const roleName = role.name || role.role;

  return (
    <div className="permissionModalOverlay" onClick={onClose}>
      <div
        className="permissionModalContainer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="permissionViewTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="permissionModalHeader">
          <h2 className="permissionModalTitle" id="permissionViewTitle">Permission</h2>
          <button
            type="button"
            className="permissionModalCloseIconButton"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FaTimes />
          </button>
        </div>

        <p className="permissionModalSubtitle">
          {isAll ? "All Permission" : `${permissionList.length} Permission`} Role{" "}
          <span className="permissionModalRole">{roleName}</span>
        </p>

        <div className="permissionModalGrid">
          {permissionList.map((permission, index) => (
            <div className="permissionModalItem" key={`${permission}-${index}`}>
              <span className="permissionModalItemNumber">{index + 1}.</span>
              <span>{permission}</span>
            </div>
          ))}
        </div>

        <div className="permissionModalFooter">
          <button type="button" className="permissionModalCloseBtn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
