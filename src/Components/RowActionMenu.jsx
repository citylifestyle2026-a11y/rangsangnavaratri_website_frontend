import { useEffect, useRef, useState } from "react";
import { FaChevronDown } from "react-icons/fa";

// "Action" dropdown used by the Role and Permission lists. Same look as the
// Staff list (staffAction__* classes). Closes when the person clicks elsewhere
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
    <div className="staffAction__wrapper" ref={wrapperRef}>
      <button
        type="button"
        className="staffAction__button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        Action
        <FaChevronDown className="staffAction__icon" />
      </button>

      <div className={`staffAction__menu ${open ? "staffAction__menuOpen" : ""}`}>
        {canEdit && (
          <button
            type="button"
            className="staffAction__item staffAction__itemEdit"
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
            className="staffAction__item staffAction__itemDelete"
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
