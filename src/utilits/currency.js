// Shared money display helper for the Expense / Income modules.
//   formatINR(1234.5)  -> "Rs. 1,234.50"
// Only changes how a value is DISPLAYED; stored values are untouched.
export const formatINR = (value) => {
  const amount = Number(value);
  const safe = Number.isFinite(amount) ? amount : 0;

  return `Rs. ${safe.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};
