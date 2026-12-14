import test from "node:test";
import assert from "node:assert/strict";
import {
  formatSingleCertificateId,
  generateIdsForDataset,
  validateCertificateIds,
} from "../src/lib/certificateIdGenerator.js";

test("formatSingleCertificateId honors startNumber 0 and customFormat", () => {
  const zeroId = formatSingleCertificateId(
    { method: "sequential", prefix: "CERT", year: 2026, startNumber: 0, digits: 3 },
    0
  );
  assert.equal(zeroId, "CERT-2026-000");

  const custom = formatSingleCertificateId(
    { customFormat: "{PREFIX}/{NUM}", prefix: "AI", startNumber: 5, digits: 2 },
    1
  );
  assert.equal(custom, "AI/06");
});

test("generateIdsForDataset guarantees unique IDs even when customFormat lacks tokens", () => {
  const rows = [{ Name: "A" }, { Name: "B" }, { Name: "C" }];
  const res = generateIdsForDataset(rows, ["Name"], {
    method: "sequential",
    customFormat: "EVENT-2026",
    digits: 2,
    startNumber: 1,
  });

  const ids = res.rows.map((r) => r["Certificate ID"]);
  assert.deepEqual(ids, ["EVENT-2026-01", "EVENT-2026-02", "EVENT-2026-03"]);
});

test("validateCertificateIds detects duplicates/empty/whitespace and allows 1-char IDs", () => {
  const rows = [
    { ID: "1" },
    { ID: "A-2" },
    { ID: "A-2" },
    { ID: "" },
    { ID: "BAD ID" },
  ];
  const validation = validateCertificateIds(rows, "ID");
  assert.equal(validation.duplicateCount, 2);
  assert.equal(validation.emptyCount, 1);
  assert.equal(validation.invalidFormatCount, 1);
  assert.equal(validation.invalidFormatIndices.has(0), false);
  assert.equal(validation.invalidFormatIndices.has(4), true);
});
