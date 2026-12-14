import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_DATA_FILE_BYTES,
  validateDataFile,
} from "../src/lib/participantData.js";

test("validateDataFile enforces supported extensions, non-empty, and size limits", () => {
  assert.equal(validateDataFile(null), "No file selected.");
  assert.equal(
    validateDataFile({ name: "list.pdf", size: 100 }),
    "Unsupported file format. Please upload a .csv, .xlsx, or .xls file."
  );
  assert.equal(
    validateDataFile({ name: "empty.csv", size: 0 }),
    "The selected file is empty."
  );
  assert.equal(
    validateDataFile({ name: "huge.xlsx", size: MAX_DATA_FILE_BYTES + 1 }),
    "File exceeds the 15 MB browser processing limit."
  );
  assert.equal(validateDataFile({ name: "roster.csv", size: 1024 }), null);
  assert.equal(validateDataFile({ name: "roster.xlsx", size: 2048 }), null);
  assert.equal(validateDataFile({ name: "roster.xls", size: 2048 }), null);
});
