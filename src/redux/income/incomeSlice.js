import { createLedgerSlice } from "../ledger/ledgerSlice";
import { incomeThunks } from "./incomeThunk";

const incomeSlice = createLedgerSlice("income", incomeThunks);

export const { clearLedgerState: clearIncomeState } = incomeSlice.actions;

export default incomeSlice.reducer;
