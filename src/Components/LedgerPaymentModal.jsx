import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaTimes } from "react-icons/fa";

import "../assets/CSS/Ledger.css";
import { formatINR } from "../utilits/currency";
import { showError, showSuccess } from "../utilits/toast";
import { PAYMENT_MODES, getPaid, getPending, todayISO } from "../utilits/ledgerPayments";

// "Add Payment" (Expense) / "Add Received" (Income) for one entry.
// `module` = see Pages/Expense.jsx. `entry` = the row the person clicked.
export default function LedgerPaymentModal({ module, entry, onClose, onSaved }) {
  const dispatch = useDispatch();
  const { saving } = useSelector((state) => state[module.sliceKey]);
  const labels = module.paymentLabels;

  const pending = getPending(entry);

  const [formData, setFormData] = useState({
    amount: pending > 0 ? String(pending) : "",
    paymentDate: todayISO(),
    mode: "cash",
    note: "",
  });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    document.body.style.overflow = "hidden";
    dispatch(module.clearAction());
    return () => {
      document.body.style.overflow = "";
    };
  }, [dispatch, module]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errors = {};
    const amount = Number(formData.amount);

    if (formData.amount === "" || !Number.isFinite(amount) || amount <= 0) {
      errors.amount = "Enter an amount greater than 0.";
    } else if (amount > pending + 0.001) {
      errors.amount = `Amount can't be more than the pending ${formatINR(pending)}.`;
    }

    if (!formData.paymentDate) {
      errors.paymentDate = "Date is required.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !validate()) return;

    try {
      const res = await dispatch(
        module.thunks.addPayment({
          id: entry._id,
          data: {
            amount: Number(formData.amount),
            paymentDate: formData.paymentDate,
            mode: formData.mode,
            note: formData.note.trim(),
          },
        })
      ).unwrap();

      showSuccess(res?.message || `${labels.single} added successfully`);
      dispatch(module.clearAction());
      onSaved();
      onClose();
    } catch (err) {
      showError(err || `Failed to save the ${labels.single.toLowerCase()}`);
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
          <h2 className="ledgerModal__title">{labels.add}</h2>
          <button
            type="button"
            className="ledgerModal__closeIcon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FaTimes />
          </button>
        </div>

        <p className="ledgerModal__entryName">{entry.name}</p>

        <div className="ledgerModal__stats">
          <div className="ledgerModal__stat">
            <span className="ledgerModal__statLabel">Amount</span>
            <span className="ledgerModal__statValue">{formatINR(entry.amount)}</span>
          </div>
          <div className="ledgerModal__stat">
            <span className="ledgerModal__statLabel">{labels.paidColumn}</span>
            <span className="ledgerModal__statValue">{formatINR(getPaid(entry))}</span>
          </div>
          <div className="ledgerModal__stat">
            <span className="ledgerModal__statLabel">{labels.pendingColumn}</span>
            <span className="ledgerModal__statValue ledgerModal__statValueAccent">
              {formatINR(pending)}
            </span>
          </div>
        </div>

        <div className="ledgerModal__grid">
          <div className="ledgerModal__field ledgerModal__fieldHalf">
            <label className="ledgerModal__label" htmlFor="ledgerPayAmount">
              Amount <span className="ledgerModal__required">*</span>
            </label>
            <input
              id="ledgerPayAmount"
              type="number"
              name="amount"
              min="0"
              step="0.01"
              inputMode="decimal"
              className="ledgerModal__input"
              placeholder="Amount"
              value={formData.amount}
              onChange={handleChange}
              onWheel={(e) => e.currentTarget.blur()}
              autoFocus
            />
            {formErrors.amount && <p className="ledgerModal__error">{formErrors.amount}</p>}
          </div>

          <div className="ledgerModal__field ledgerModal__fieldHalf">
            <label className="ledgerModal__label" htmlFor="ledgerPayDate">
              Date <span className="ledgerModal__required">*</span>
            </label>
            <input
              id="ledgerPayDate"
              type="date"
              name="paymentDate"
              className="ledgerModal__input"
              value={formData.paymentDate}
              onChange={handleChange}
            />
            {formErrors.paymentDate && (
              <p className="ledgerModal__error">{formErrors.paymentDate}</p>
            )}
          </div>

          <div className="ledgerModal__field ledgerModal__fieldFull">
            <label className="ledgerModal__label" htmlFor="ledgerPayMode">
              Mode
            </label>
            <select
              id="ledgerPayMode"
              name="mode"
              className="ledgerModal__input ledgerModal__select"
              value={formData.mode}
              onChange={handleChange}
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ledgerModal__field ledgerModal__fieldFull">
            <label className="ledgerModal__label" htmlFor="ledgerPayNote">
              Note
            </label>
            <textarea
              id="ledgerPayNote"
              name="note"
              className="ledgerModal__input ledgerModal__textarea"
              placeholder="Note (optional)"
              value={formData.note}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="ledgerModal__footer">
          <button type="button" className="ledgerModal__btnClose" onClick={onClose} disabled={saving}>
            Close
          </button>
          <button type="submit" className="ledgerModal__btnPrimary" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
