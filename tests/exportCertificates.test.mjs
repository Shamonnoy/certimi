import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCertificateFilename,
  sanitizeFilenamePart,
} from "../src/lib/exportCertificates.js";

test("sanitizeFilenamePart strips invalid path characters and normalizes spaces", () => {
  assert.equal(
    sanitizeFilenamePart('  Ada / Lovelace: "2026"*?<>|  '),
    "Ada_Lovelace_2026"
  );
  assert.equal(sanitizeFilenamePart(""), "");
  assert.equal(sanitizeFilenamePart("a".repeat(100)).length, 64);
});

test("buildCertificateFilename combines ID + name and deduplicates case-insensitively", () => {
  const usedNames = new Set();
  const mappings = {
    full_name: { type: "single", sourceColumns: ["Name"], status: "mapped" },
    certificate_id: { type: "single", sourceColumns: ["ID"], status: "mapped" },
  };
  const headers = ["Name", "ID"];

  const f1 = buildCertificateFilename({
    record: { Name: "Ada Lovelace", ID: "CERT-001" },
    index: 0,
    columnMappings: mappings,
    headers,
    extension: "pdf",
    usedNames,
  });
  const f2 = buildCertificateFilename({
    record: { Name: "ada lovelace", ID: "cert-001" },
    index: 1,
    columnMappings: mappings,
    headers,
    extension: "pdf",
    usedNames,
  });
  const f3 = buildCertificateFilename({
    record: {},
    index: 2,
    columnMappings: {},
    headers,
    extension: "png",
    usedNames,
  });

  assert.equal(f1, "CERT-001_Ada_Lovelace.pdf");
  assert.equal(f2, "cert-001_ada_lovelace-2.pdf");
  assert.equal(f3, "certificate_3.png");
});
