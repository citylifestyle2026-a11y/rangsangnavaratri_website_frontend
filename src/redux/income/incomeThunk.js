import { incomeService } from "../../services/incomeService";
import { createLedgerThunks } from "../ledger/ledgerThunk";

export const incomeThunks = createLedgerThunks("income", incomeService, "income");

export const {
  createTag: createIncomeTag,
  getAllTags: getAllIncomeTags,
  createEntry: createIncome,
  getAllEntries: getAllIncomes,
  updateEntry: updateIncome,
  deleteEntry: deleteIncome,
  addPayment: addIncomePayment,
  getPayments: getIncomePayments,
  deletePayment: deleteIncomePayment,
} = incomeThunks;
