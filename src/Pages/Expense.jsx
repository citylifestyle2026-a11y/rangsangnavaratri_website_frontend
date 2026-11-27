import LedgerPage from "../Components/LedgerPage";
import { expenseThunks } from "../redux/expense/expenseThunk";
import { clearExpenseState } from "../redux/expense/expenseSlice";

// Defined once at module level so the object identity is stable across
// renders (LedgerPage / its modals use it in effect dependency lists).
const EXPENSE_MODULE = {
  sliceKey: "expense",
  title: "Expenses",
  label: "Expense",
  addButtonLabel: "Add Expenses",
  summaryLabels: {
    total: "Gross Total Expense",
    payment: "Gross Total Expense Payment",
  },
  thunks: expenseThunks,
  clearAction: clearExpenseState,
};

export default function Expense() {
  return <LedgerPage module={EXPENSE_MODULE} />;
}
