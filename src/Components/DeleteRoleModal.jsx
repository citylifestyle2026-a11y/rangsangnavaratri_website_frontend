import { useEffect } from "react";
import "../assets/CSS/DeleteRoleModal.css";

// Generic "are you sure" dialog. Used for roles, and (through
// DeletePermissionModal) for permissions.
export default function DeleteRoleModal({
  roleName,
  title = "Delete Role",
  warning = "",
  deleting = false,
  onClose,
  onConfirm,
}) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="roleDeleteOverlay" onClick={onClose}>
      <div
        className="roleDeleteContainer"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="roleDeleteTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="roleDeleteTitle" id="roleDeleteTitle">{title}</h2>
        <p className="roleDeleteMessage">
          Are you sure want to delete <span className="roleDeleteHighlight">{roleName}</span>?
        </p>
        {warning && <p className="roleDeleteWarning">{warning}</p>}

        <div className="roleDeleteFooter">
          <button type="button" className="roleDeleteCloseBtn" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="roleDeleteDeleteBtn"
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
