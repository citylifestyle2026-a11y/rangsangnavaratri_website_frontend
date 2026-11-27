import LedgerPage from "../Components/LedgerPage";
import { incomeThunks } from "../redux/income/incomeThunk";
import { clearIncomeState } from "../redux/income/incomeSlice";

// Defined once at module level so the object identity is stable across
// renders (LedgerPage / its modals use it in effect dependency lists).
const INCOME_MODULE = {
  sliceKey: "income",
  title: "Incomes",
  label: "Income",
  addButtonLabel: "Add Incomes",
  summaryLabels: {
    total: "Gross Total Income",
    payment: "Gross Total Income Payment",
  },
  thunks: incomeThunks,
  clearAction: clearIncomeState,
};

export default function Income() {
  return <LedgerPage module={INCOME_MODULE} />;
}
