import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  entries: [],
  tags: [],

  // Totals for the summary card on top of the page. Sent by the API next
  // to the list: { summary: { grossTotal, grossPayment, grossPending } }
  //   grossTotal   = sum of the entries' amounts
  //   grossPayment = sum of the payments made (expense) / received (income)
  //   grossPending = grossTotal - grossPayment
  // All three follow the Tag / Search filter that is currently applied.
  summary: { grossTotal: 0, grossPayment: 0, grossPending: 0 },

  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,

  loading: false, // list is being fetched (drives the table's loading row)
  saving: false, // create / update / delete / create-tag in flight (drives modal buttons)
  error: null,
  success: false,
  message: "",
};

// Builds the reducer of one ledger module from its thunks
// (see ledgerThunk.js). `clear` resets only the transient flags.
export const createLedgerSlice = (name, thunks) => {
  const slice = createSlice({
    name,
    initialState,

    reducers: {
      clearLedgerState: (state) => {
        state.saving = false;
        state.error = null;
        state.success = false;
        state.message = "";
      },
    },

    extraReducers: (builder) => {
      // ----- list -----
      builder
        .addCase(thunks.getAllEntries.pending, (state) => {
          state.loading = true;
          state.error = null;
        })
        .addCase(thunks.getAllEntries.fulfilled, (state, action) => {
          state.loading = false;
          state.entries = action.payload.data || [];

          const pagination = action.payload.pagination || {};
          state.total = pagination.total ?? state.entries.length;
          state.page = pagination.page ?? 1;
          state.limit = pagination.limit ?? state.limit;
          state.totalPages = pagination.totalPages ?? 1;

          if (action.payload.summary) {
            state.summary = {
              grossTotal: Number(action.payload.summary.grossTotal) || 0,
              grossPayment: Number(action.payload.summary.grossPayment) || 0,
              grossPending: Number(action.payload.summary.grossPending) || 0,
            };
          }
        })
        .addCase(thunks.getAllEntries.rejected, (state, action) => {
          state.loading = false;
          state.error = action.payload;
        });

      // ----- tags -----
      builder.addCase(thunks.getAllTags.fulfilled, (state, action) => {
        state.tags = action.payload.data || [];
      });

      // ----- create / update / delete (entries + tags) -----
      [
        thunks.createTag,
        thunks.createEntry,
        thunks.updateEntry,
        thunks.deleteEntry,
        thunks.addPayment,
        thunks.deletePayment,
      ].forEach((thunk) => {
        builder
          .addCase(thunk.pending, (state) => {
            state.saving = true;
            state.error = null;
          })
          .addCase(thunk.fulfilled, (state, action) => {
            state.saving = false;
            state.success = true;
            state.message = action.payload?.message || "";
          })
          .addCase(thunk.rejected, (state, action) => {
            state.saving = false;
            state.error = action.payload;
          });
      });
    },
  });

  return slice;
};
