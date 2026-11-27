import { incomeService } from "../../services/incomeService";
import { createLedgerThunks } from "../ledger/ledgerThunk";

export const {
  createTag: createIncomeTag,
  getAllTags: getAllIncomeTags,
  createEntry: createIncome,
  getAllEntries: getAllIncomes,
  updateEntry: updateIncome,
  deleteEntry: deleteIncome,
} = createLedgerThunks("income", incomeService, "income");

export const incomeThunks = {
  createTag: createIncomeTag,
  getAllTags: getAllIncomeTags,
  createEntry: createIncome,
  getAllEntries: getAllIncomes,
  updateEntry: updateIncome,
  deleteEntry: deleteIncome,
};
