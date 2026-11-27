import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaTimes } from "react-icons/fa";

import "../assets/CSS/Ledger.css";
import { showError, showSuccess } from "../utilits/toast";
import { getErrorText } from "../utilits/apiError";

// "Add Tag" modal shared by the Expense and Income pages.
// `module` = { sliceKey, label, thunks, clearAction } — see Pages/Expense.jsx.
export default function LedgerTagModal({ module, onClose }) {
  const dispatch = useDispatch();
  const { saving } = useSelector((state) => state[module.sliceKey]);

  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");

  useEffect(() => {
    document.body.style.overflow = "hidden";
    dispatch(module.clearAction());

    return () => {
      document.body.style.overflow = "";
    };
  }, [dispatch, module]);

  const handleSubmit = async (e) => {
    e?.preventDefault();

    if (saving) return;

    if (!name.trim()) {
      setNameError("Name is required.");
      return;
    }

    try {
      const res = await dispatch(
        module.thunks.createTag({ name: name.trim() })
      ).unwrap();

      showSuccess(res?.message || "Tag created successfully");

      // Refresh the Tags dropdown used by the entry modal + page filter.
      dispatch(module.thunks.getAllTags());
      dispatch(module.clearAction());
      onClose();
    } catch (err) {
      const message = getErrorText(err, "Failed to create tag");

      if (message.toLowerCase().includes("tag")) {
        setNameError(message);
        return;
      }

      showError(message);
    }
  };

  return (
    <div className="ledgerModal__overlay" onClick={onClose}>
      <form
        className="ledgerModal__box ledgerModal__boxSmall"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="ledgerModal__header">
          <h2 className="ledgerModal__title">Add Tag</h2>
          <button
            type="button"
            className="ledgerModal__closeIcon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FaTimes />
          </button>
        </div>

        <div className="ledgerModal__grid">
          <div className="ledgerModal__field ledgerModal__fieldFull">
            <label className="ledgerModal__label" htmlFor="ledgerTagName">
              Name <span className="ledgerModal__required">*</span>
            </label>
            <input
              id="ledgerTagName"
              type="text"
              className="ledgerModal__input"
              placeholder="Name"
              value={name}
              autoFocus
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError("");
              }}
            />
            {nameError && <p className="ledgerModal__error">{nameError}</p>}
          </div>
        </div>

        <div className="ledgerModal__footer">
          <button
            type="button"
            className="ledgerModal__btnClose"
            onClick={onClose}
            disabled={saving}
          >
            Close
          </button>
          <button
            type="submit"
            className="ledgerModal__btnPrimary"
            disabled={saving}
          >
            {saving ? "Saving..." : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
