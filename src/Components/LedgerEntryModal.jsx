import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaTimes } from "react-icons/fa";

import "../assets/CSS/Ledger.css";
import { showError, showSuccess } from "../utilits/toast";
import { getErrorText } from "../utilits/apiError";
import { formatINR } from "../utilits/currency";
import { getPaid } from "../utilits/ledgerPayments";

const EMPTY_FORM = {
  eventId: "",
  tag: "",
  name: "",
  amount: "",
  description: "",
};

const getEntryEventId = (entry) =>
  entry?.eventId && typeof entry.eventId === "object"
    ? entry.eventId._id || ""
    : entry?.eventId || "";

// The API may send an entry's tag populated ({ _id, name }) or as a bare id.
export const getEntryTagId = (entry) =>
  entry?.tag && typeof entry.tag === "object" ? entry.tag._id : entry?.tag || "";

export const getEntryTagName = (entry) =>
  entry?.tag && typeof entry.tag === "object"
    ? entry.tag.name
    : entry?.tagName || "";

// Add / Edit modal shared by the Expense and Income pages.
// `module` = { sliceKey, label, thunks, clearAction } — see Pages/Expense.jsx.
export default function LedgerEntryModal({
  module,
  onClose,
  isEditMode = false,
  editData = null,
  onSaved,
  eventOptions = [],
  eventsLoading = false,
  eventsError = "",
}) {
  const dispatch = useDispatch();
  const { tags, saving } = useSelector((state) => state[module.sliceKey]);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    document.body.style.overflow = "hidden";
    dispatch(module.clearAction());

    return () => {
      document.body.style.overflow = "";
    };
  }, [dispatch, module]);

  useEffect(() => {
    if (isEditMode && editData) {
      setFormData({
        eventId: getEntryEventId(editData),
        tag: getEntryTagId(editData),
        name: editData.name || "",
        amount: editData.amount ?? "",
        description: editData.description || "",
      });
    } else {
      setFormData(EMPTY_FORM);
    }

    setFormErrors({});
  }, [isEditMode, editData]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errors = {};

    if (!formData.eventId) errors.eventId = "Event is required.";
    if (!formData.tag) errors.tag = "Tag is required.";
    if (!formData.name.trim()) errors.name = "Name is required.";

    if (formData.amount === "" || formData.amount === null) {
      errors.amount = "Amount is required.";
    } else if (!(Number(formData.amount) > 0)) {
      errors.amount = "Amount must be greater than 0.";
    } else if (isEditMode && Number(formData.amount) < getPaid(editData) - 0.001) {
      // Money has already been paid / received against this entry
      errors.amount = `Amount can't be less than the ${formatINR(getPaid(editData))} already paid.`;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();

    if (saving) return;
    if (!validate()) return;

    const payload = {
      eventId: formData.eventId,
      tag: formData.tag,
      name: formData.name.trim(),
      amount: Number(formData.amount),
      description: formData.description.trim(),
    };

    try {
      const res = isEditMode
        ? await dispatch(
            module.thunks.updateEntry({ id: editData._id, data: payload })
          ).unwrap()
        : await dispatch(module.thunks.createEntry(payload)).unwrap();

      showSuccess(
        res?.message ||
          `${module.label} ${isEditMode ? "updated" : "created"} successfully`
      );

      dispatch(module.clearAction());

      // The page refetches with its own current page/search/sort/filter.
      if (onSaved) onSaved();

      onClose();
    } catch (err) {
      showError(getErrorText(err, `Failed to save ${module.label.toLowerCase()}`));
    }
  };

  return (
    <div className="ledgerModal__overlay" onClick={onClose}>
      <form
        className="ledgerModal__box"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="ledgerModal__header">
          <h2 className="ledgerModal__title">
            {isEditMode ? `Edit ${module.label}` : `Add ${module.label}`}
          </h2>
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
          <div className="ledgerModal__field ledgerModal__fieldHalf">
            <label className="ledgerModal__label" htmlFor="ledgerEntryEvent">
              Event <span className="ledgerModal__required">*</span>
            </label>
            <select
              id="ledgerEntryEvent"
              name="eventId"
              className="ledgerModal__input ledgerModal__select"
              value={formData.eventId}
              onChange={handleChange}
              disabled={
                eventsLoading || Boolean(eventsError) || eventOptions.length === 0
              }
              required
            >
              <option value="">
                {eventsLoading ? "Loading events..." : "Select an event"}
              </option>
              {eventOptions.map((event) => (
                <option key={event.value} value={event.value}>
                  {event.label}
                </option>
              ))}
            </select>
            {(formErrors.eventId ||
              eventsError ||
              (!eventsLoading && !eventsError && eventOptions.length === 0)) && (
              <p className="ledgerModal__error">
                {formErrors.eventId ||
                  eventsError ||
                  "No events found. Create an event before adding this record."}
              </p>
            )}
          </div>

          <div className="ledgerModal__field ledgerModal__fieldHalf">
            <label className="ledgerModal__label" htmlFor="ledgerEntryTag">
              Tags <span className="ledgerModal__required">*</span>
            </label>
            <select
              id="ledgerEntryTag"
              name="tag"
              className="ledgerModal__input ledgerModal__select"
              value={formData.tag}
              onChange={handleChange}
            >
              <option value="">select an option</option>
              {tags.map((tag) => (
                <option key={tag._id} value={tag._id}>
                  {tag.name}
                </option>
              ))}
            </select>
            {formErrors.tag && (
              <p className="ledgerModal__error">{formErrors.tag}</p>
            )}
          </div>

          <div className="ledgerModal__field ledgerModal__fieldHalf">
            <label className="ledgerModal__label" htmlFor="ledgerEntryName">
              Name <span className="ledgerModal__required">*</span>
            </label>
            <input
              id="ledgerEntryName"
              type="text"
              name="name"
              className="ledgerModal__input"
              placeholder="Name"
              value={formData.name}
              onChange={handleChange}
            />
            {formErrors.name && (
              <p className="ledgerModal__error">{formErrors.name}</p>
            )}
          </div>

          <div className="ledgerModal__field ledgerModal__fieldHalf">
            <label className="ledgerModal__label" htmlFor="ledgerEntryAmount">
              Amount <span className="ledgerModal__required">*</span>
            </label>
            <input
              id="ledgerEntryAmount"
              type="number"
              name="amount"
              min="0"
              step="0.01"
              inputMode="decimal"
              className="ledgerModal__input"
              placeholder="Amount"
              value={formData.amount}
              onChange={handleChange}
              // Stops the mouse wheel from silently changing the amount.
              onWheel={(e) => e.currentTarget.blur()}
            />
            {formErrors.amount && (
              <p className="ledgerModal__error">{formErrors.amount}</p>
            )}
          </div>

          <div className="ledgerModal__field ledgerModal__fieldFull">
            <label className="ledgerModal__label" htmlFor="ledgerEntryDesc">
              Description
            </label>
            <textarea
              id="ledgerEntryDesc"
              name="description"
              className="ledgerModal__input ledgerModal__textarea"
              placeholder="Description"
              value={formData.description}
              onChange={handleChange}
            />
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
            {saving ? "Saving..." : isEditMode ? "Save" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
