import { expenseService } from "../../services/expenseService";
import { createLedgerThunks } from "../ledger/ledgerThunk";

export const expenseThunks = createLedgerThunks("expense", expenseService, "expense");

export const {
  createTag: createExpenseTag,
  getAllTags: getAllExpenseTags,
  createEntry: createExpense,
  getAllEntries: getAllExpenses,
  updateEntry: updateExpense,
  deleteEntry: deleteExpense,
  addPayment: addExpensePayment,
  getPayments: getExpensePayments,
  deletePayment: deleteExpensePayment,
} = expenseThunks;
