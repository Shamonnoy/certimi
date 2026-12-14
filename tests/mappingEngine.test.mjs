import test from "node:test";
import assert from "node:assert/strict";
import {
  createEmptyMapping,
  evaluateMapping,
  migrateLegacyMappings,
} from "../src/lib/mapping/mappingEngine.js";

test("evaluateMapping handles single, composite, fixed, and expression modes", () => {
  const headers = ["First", "Last", "Alt", "Title"];
  const record = { First: "Ada", Last: "Lovelace", Alt: "", Title: "Computer Science" };

  const single = evaluateMapping(
    createEmptyMapping({ type: "single", sourceColumns: ["First"] }),
    record,
    headers
  );
  assert.equal(single.value, "Ada");
  assert.equal(single.isMissing, false);

  const composite = evaluateMapping(
    createEmptyMapping({
      type: "composite",
      sourceColumns: ["First", "Last"],
      separator: "space",
    }),
    record,
    headers
  );
  assert.equal(composite.value, "Ada Lovelace");

  const fixed = evaluateMapping(
    createEmptyMapping({ type: "fixed", fixedText: "2026 Cohort" }),
    record,
    headers
  );
  assert.equal(fixed.value, "2026 Cohort");

  const initials = evaluateMapping(
    createEmptyMapping({
      type: "expression",
      expressionOp: "initials",
      sourceColumns: ["First", "Last"],
      separator: "space",
    }),
    record,
    headers
  );
  assert.equal(initials.value, "A. L.");

  const coalesce = evaluateMapping(
    createEmptyMapping({
      type: "expression",
      expressionOp: "coalesce",
      sourceColumns: ["Alt", "Title"],
    }),
    record,
    headers
  );
  assert.equal(coalesce.value, "Computer Science");
});

test("evaluateMapping applies fallback for empty or invalid mappings", () => {
  const headers = ["Name"];
  const emptyRes = evaluateMapping(
    createEmptyMapping({
      type: "single",
      sourceColumns: ["Name"],
      fallback: "Participant",
    }),
    { Name: "  " },
    headers
  );
  assert.equal(emptyRes.value, "Participant");
  assert.equal(emptyRes.isFallback, true);

  const invalidRes = evaluateMapping(
    createEmptyMapping({
      type: "single",
      sourceColumns: ["MissingCol"],
      fallback: "Default",
    }),
    { Name: "Ada" },
    headers
  );
  assert.equal(invalidRes.isInvalid, true);
  assert.equal(invalidRes.value, "Default");
});

test("migrateLegacyMappings upgrades column-first objects", () => {
  const migrated = migrateLegacyMappings(
    { "Participant Name": "full_name", Course: "course_name" },
    ["Participant Name"]
  );
  assert.equal(migrated.full_name.type, "single");
  assert.equal(migrated.full_name.status, "mapped");
  assert.deepEqual(migrated.full_name.sourceColumns, ["Participant Name"]);
  assert.equal(migrated.course_name.status, "invalid");
});
