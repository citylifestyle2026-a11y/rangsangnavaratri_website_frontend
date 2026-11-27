import { expenseService } from "../../services/expenseService";
import { createLedgerThunks } from "../ledger/ledgerThunk";

export const {
  createTag: createExpenseTag,
  getAllTags: getAllExpenseTags,
  createEntry: createExpense,
  getAllEntries: getAllExpenses,
  updateEntry: updateExpense,
  deleteEntry: deleteExpense,
} = createLedgerThunks("expense", expenseService, "expense");

export const expenseThunks = {
  createTag: createExpenseTag,
  getAllTags: getAllExpenseTags,
  createEntry: createExpense,
  getAllEntries: getAllExpenses,
  updateEntry: updateExpense,
  deleteEntry: deleteExpense,
};
