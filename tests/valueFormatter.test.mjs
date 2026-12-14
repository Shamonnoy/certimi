import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDateValue,
  formatNumberValue,
  formatValue,
} from "../src/lib/mapping/valueFormatter.js";

test("formatDateValue handles Excel serials, ISO, DD/MM/YYYY, and MM/DD/YYYY", () => {
  // Excel serial 46000 = 2025-12-09 (must not shift back 1 day in UTC-negative zones)
  assert.equal(formatDateValue("46000", "YYYY-MM-DD"), "2025-12-09");
  assert.equal(formatDateValue("2026-12-10", "DD MMMM YYYY"), "10 December 2026");
  assert.equal(formatDateValue("25/12/2026", "MMMM D, YYYY"), "December 25, 2026");
  assert.equal(formatDateValue("12/25/2026", "MMM D, YYYY"), "Dec 25, 2026");
  assert.equal(formatDateValue("2026-12-10", "MM/DD/YYYY"), "12/10/2026");
});

test("formatNumberValue and formatValue apply number, case, trim, and affixes", () => {
  assert.equal(formatNumberValue("1234.5", "integer"), "1,235");
  assert.equal(formatNumberValue("98.5", "decimal2"), "98.50");
  assert.equal(formatNumberValue("95", "percent"), "95%");

  const out = formatValue("  ada lovelace  ", {
    trim: true,
    textCase: "title",
    prefix: "Ms. ",
    suffix: "!",
  });
  assert.equal(out, "Ms. Ada Lovelace!");
});
