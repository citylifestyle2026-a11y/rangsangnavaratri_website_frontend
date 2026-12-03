import { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { FaTimes, FaTrashAlt } from "react-icons/fa";

import "../assets/CSS/Ledger.css";
import DeleteConfirmModal from "./DeleteConfirmModal";
import { formatDate } from "../utilits/DateFormat";
import { formatINR } from "../utilits/currency";
import { showError, showSuccess } from "../utilits/toast";
import { getModeLabel, getPaid, getPending } from "../utilits/ledgerPayments";

// "View Payments" for one entry: every installment, with a delete button.
// `onChanged` runs after a payment is deleted so the page refreshes its
// Paid / Pending / Status columns and the summary totals.
export default function LedgerPaymentsModal({ module, entry, onClose, onChanged }) {
  const dispatch = useDispatch();
  const labels = module.paymentLabels;

  const [payments, setPayments] = useState([]);
  const [info, setInfo] = useState(entry);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await dispatch(module.thunks.getPayments(entry._id)).unwrap();
      setPayments(res?.data || []);
      if (res?.entry) setInfo((prev) => ({ ...prev, ...res.entry }));
    } catch (err) {
      setError(err || "Failed to load payments.");
    } finally {
      setLoading(false);
    }
  }, [dispatch, module, entry._id]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    load();
    return () => {
      document.body.style.overflow = "";
    };
  }, [load]);

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await dispatch(
        module.thunks.deletePayment({ id: entry._id, paymentId: deleteTarget._id })
      ).unwrap();
      showSuccess(res?.message || `${labels.single} deleted successfully`);
      dispatch(module.clearAction());
      setDeleteTarget(null);
      await load();
      onChanged();
    } catch (err) {
      showError(err || `Failed to delete the ${labels.single.toLowerCase()}`);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
    <div className="ledgerModal__overlay" onClick={onClose}>
      <div
        className="ledgerModal__box ledgerModal__boxWide"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="ledgerModal__header">
          <h2 className="ledgerModal__title">{labels.view}</h2>
          <button
            type="button"
            className="ledgerModal__closeIcon"
            onClick={onClose}
            aria-label="Close modal"
          >
            <FaTimes />
          </button>
        </div>

        <p className="ledgerModal__entryName">{info.name}</p>

        <div className="ledgerModal__stats">
          <div className="ledgerModal__stat">
            <span className="ledgerModal__statLabel">Amount</span>
            <span className="ledgerModal__statValue">{formatINR(info.amount)}</span>
          </div>
          <div className="ledgerModal__stat">
            <span className="ledgerModal__statLabel">{labels.paidColumn}</span>
            <span className="ledgerModal__statValue">{formatINR(getPaid(info))}</span>
          </div>
          <div className="ledgerModal__stat">
            <span className="ledgerModal__statLabel">{labels.pendingColumn}</span>
            <span className="ledgerModal__statValue ledgerModal__statValueAccent">
              {formatINR(getPending(info))}
            </span>
          </div>
        </div>

        <div className="ledgerModal__tableWrap">
          <table className="ledgerModal__table">
            <thead>
              <tr>
                <th>Date</th>
                <th className="ledgerModal__numCol">Amount</th>
                <th>Mode</th>
                <th>Note</th>
                <th>By</th>
                <th aria-label="Delete" />
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={6} className="ledgerModal__tableMsg">Loading...</td>
                </tr>
              )}

              {!loading && error && (
                <tr>
                  <td colSpan={6} className="ledgerModal__tableMsg ledgerModal__tableMsgError">
                    {error}
                  </td>
                </tr>
              )}

              {!loading && !error && payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="ledgerModal__tableMsg">
                    No {labels.single.toLowerCase()} added yet.
                  </td>
                </tr>
              )}

              {!loading &&
                !error &&
                payments.map((payment) => (
                  <tr key={payment._id}>
                    <td>{formatDate(payment.paymentDate || payment.createdAt)}</td>
                    <td className="ledgerModal__numCol">{formatINR(payment.amount)}</td>
                    <td>{getModeLabel(payment.mode)}</td>
                    <td className="ledgerModal__noteCell">{payment.note || "-"}</td>
                    <td>{payment.createdBy?.name || "-"}</td>
                    <td className="ledgerModal__actionCol">
                      <button
                        type="button"
                        className="ledgerModal__iconBtn"
                        aria-label={`Delete ${formatINR(payment.amount)} ${labels.single.toLowerCase()}`}
                        onClick={() => setDeleteTarget(payment)}
                      >
                        <FaTrashAlt />
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="ledgerModal__footer">
          <button type="button" className="ledgerModal__btnClose" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>

      {deleteTarget && (
        <DeleteConfirmModal
          itemName={`${formatINR(deleteTarget.amount)} (${formatDate(
            deleteTarget.paymentDate || deleteTarget.createdAt
          )})`}
          entityLabel={labels.single.toLowerCase()}
          onClose={() => !deleting && setDeleteTarget(null)}
          onDelete={handleDelete}
        />
      )}
    </>
  );
}
