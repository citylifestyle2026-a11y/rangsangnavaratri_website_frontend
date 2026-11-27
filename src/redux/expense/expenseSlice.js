import { createLedgerSlice } from "../ledger/ledgerSlice";
import { expenseThunks } from "./expenseThunk";

const expenseSlice = createLedgerSlice("expense", expenseThunks);

export const { clearLedgerState: clearExpenseState } = expenseSlice.actions;

export default expenseSlice.reducer;
