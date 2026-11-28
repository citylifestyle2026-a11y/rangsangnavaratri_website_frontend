import { useEffect, useRef, useState } from "react";
import { FaChevronDown } from "react-icons/fa";

// "Action" dropdown used by the Role and Permission lists. Same look as the
// Users list (userAction__* classes). Closes when the person clicks elsewhere
// or presses Escape.
//
// canEdit / canDelete hide the matching item (pass the person's permission);
// when both are false the whole menu is hidden.
export default function RowActionMenu({ onEdit, onDelete, canEdit = true, canDelete = true }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handleOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  if (!canEdit && !canDelete) return null;

  return (
    <div className="userAction__wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="userAction__button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        Action
        <FaChevronDown className="userAction__icon" />
      </button>

      <div className={`userAction__menu ${open ? "userAction__menuOpen" : ""}`}>
        {canEdit && (
          <button
            type="button"
            className="userAction__item userAction__itemEdit"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
          >
            Edit
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            className="userAction__item userAction__itemDelete"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
