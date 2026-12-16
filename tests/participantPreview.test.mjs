import test from "node:test";
import assert from "node:assert/strict";
import {
  getUnresolvedPlaceholders,
  resolveCertificateText,
} from "../src/lib/mapping/participantPreview.js";
import { SAMPLE_PLACEHOLDER_VALUES } from "../src/lib/mockData.js";

test("resolveCertificateText formats mapped values and uses a fallback for a blank field", () => {
  const record = { Recipient: "  Rowan Example  ", Workshop: "" };
  const mappings = {
    full_name: {
      type: "single",
      sourceColumns: ["Recipient"],
      formatting: { textCase: "upper" },
    },
    course_name: {
      type: "single",
      sourceColumns: ["Workshop"],
      fallback: "Workshop pending",
    },
  };

  assert.deepEqual(
    resolveCertificateText("{{full_name}} · {{course_name}}", record, mappings, [
      "Recipient",
      "Workshop",
    ]),
    {
      text: "ROWAN EXAMPLE · Workshop pending",
      hasUnresolved: false,
      unresolvedTokens: [],
    }
  );
});

test("resolveCertificateText preserves placeholders with missing mappings or columns", () => {
  const text = "For {{ full_name }} · {{certificate_id}}";
  const record = { Recipient: "Rowan Example" };
  const mappings = {
    full_name: { type: "single", sourceColumns: ["Missing column"] },
  };

  assert.deepEqual(resolveCertificateText(text, record, mappings, ["Recipient"]), {
    text,
    hasUnresolved: true,
    unresolvedTokens: ["full_name", "certificate_id"],
  });
});

test("resolveCertificateText handles empty input and opts in to sample substitution", () => {
  const text = "For {{full_name}}";
  const noIssues = { hasUnresolved: false, unresolvedTokens: [] };

  assert.deepEqual(resolveCertificateText(""), { text: "", ...noIssues });
  assert.deepEqual(resolveCertificateText(text), { text, ...noIssues });
  assert.deepEqual(resolveCertificateText(text, null, {}, [], true), {
    text: "For " + SAMPLE_PLACEHOLDER_VALUES["{{full_name}}"],
    ...noIssues,
  });
});

test("getUnresolvedPlaceholders reports distinct unmapped and invalid tokens", () => {
  const elements = [
    { text: "{{full_name}} · {{certificate_id}}" },
    { text: "{{course_name}} · {{ full_name }}" },
  ];
  const mappings = {
    certificate_id: { type: "single", sourceColumns: ["Missing column"] },
    course_name: { type: "fixed", fixedText: "Sample Workshop" },
  };

  assert.deepEqual(getUnresolvedPlaceholders(elements, mappings, ["Recipient"]), [
    { key: "full_name", reason: "unmapped" },
    { key: "certificate_id", reason: "invalid" },
  ]);
});
