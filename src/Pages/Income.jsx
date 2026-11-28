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
    pending: "Gross Pending Income",
  },
  // Wording of the payment feature (an income is RECEIVED in installments)
  paymentLabels: {
    add: "Add Received",
    view: "View Received",
    paidColumn: "Received",
    pendingColumn: "Pending",
    single: "Received amount",
    status: { unpaid: "Not Received", partial: "Partly Received", paid: "Received" },
  },
  thunks: incomeThunks,
  clearAction: clearIncomeState,
};

export default function Income() {
  return <LedgerPage module={INCOME_MODULE} />;
}
