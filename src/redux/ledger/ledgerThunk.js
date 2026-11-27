import { createAsyncThunk } from "@reduxjs/toolkit";
import { getApiErrorMessage } from "../../utilits/apiError";

// Builds the 6 async thunks of one ledger module (expense / income).
// `name` namespaces the action types ("expense/createTag", ...), `label`
// is the lowercase word used in fallback error messages.
export const createLedgerThunks = (name, service, label) => {
  const makeThunk = (type, call, fallback) =>
    createAsyncThunk(`${name}/${type}`, async (arg, thunkAPI) => {
      try {
        return await call(arg);
      } catch (error) {
        return thunkAPI.rejectWithValue(getApiErrorMessage(error, fallback));
      }
    });

  return {
    createTag: makeThunk(
      "createTag",
      (data) => service.createTag(data),
      `Failed to create ${label} tag`
    ),
    getAllTags: makeThunk(
      "getAllTags",
      () => service.getAllTags(),
      `Failed to fetch ${label} tags`
    ),
    createEntry: makeThunk(
      "createEntry",
      (data) => service.createEntry(data),
      `Failed to create ${label}`
    ),
    getAllEntries: makeThunk(
      "getAllEntries",
      (params) => service.getAllEntries(params),
      `Failed to fetch ${label}s`
    ),
    updateEntry: makeThunk(
      "updateEntry",
      ({ id, data }) => service.updateEntry(id, data),
      `Failed to update ${label}`
    ),
    deleteEntry: makeThunk(
      "deleteEntry",
      (id) => service.deleteEntry(id),
      `Failed to delete ${label}`
    ),
  };
};
