// Small helpers shared by the Expense / Income payment screens.

export const PAYMENT_MODES = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank Transfer" },
  { value: "cheque", label: "Cheque" },
];

export const getModeLabel = (mode) =>
  PAYMENT_MODES.find((m) => m.value === mode)?.label || mode || "-";

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// The API sends paidAmount / pendingAmount / status with every entry. These
// fall back to a calculation so the screen still behaves if one is missing.
export const getPaid = (entry) => round2(entry?.paidAmount ?? 0);

export const getPending = (entry) =>
  entry?.pendingAmount !== undefined && entry?.pendingAmount !== null
    ? round2(entry.pendingAmount)
    : Math.max(round2((Number(entry?.amount) || 0) - getPaid(entry)), 0);

// "unpaid" | "partial" | "paid"
export const getStatus = (entry) => {
  if (entry?.status === "unpaid" || entry?.status === "partial" || entry?.status === "paid") {
    return entry.status;
  }
  const paid = getPaid(entry);
  if (paid <= 0) return "unpaid";
  return getPending(entry) <= 0 ? "paid" : "partial";
};

// Today as YYYY-MM-DD in the person's own time zone (for <input type="date">)
export const todayISO = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};
