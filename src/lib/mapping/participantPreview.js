import { SAMPLE_PLACEHOLDER_VALUES } from "@/lib/mockData";
import { evaluateMapping } from "./mappingEngine";
import { extractPlaceholders } from "./placeholderParser";

export function resolveCertificateText(
  text,
  record = null,
  mappings = {},
  headers = [],
  useSampleFallback = false
) {
  if (!text) {
    return { text: "", hasUnresolved: false, unresolvedTokens: [] };
  }

  if (!record) {
    if (!useSampleFallback) {
      return { text, hasUnresolved: false, unresolvedTokens: [] };
    }
    let sampleResult = text;
    for (const [token, value] of Object.entries(SAMPLE_PLACEHOLDER_VALUES)) {
      sampleResult = sampleResult.replaceAll(token, value);
    }
    return { text: sampleResult, hasUnresolved: false, unresolvedTokens: [] };
  }

  const unresolvedTokens = [];
  const resolved = text.replace(
    /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g,
    (full, key) => {
      const config = mappings ? mappings[key] : null;
      if (!config || config.type === "unmapped") {
        unresolvedTokens.push(key);
        return full;
      }
      const res = evaluateMapping(config, record, headers);
      if (res.isUnmapped || (res.isInvalid && !res.isFallback)) {
        unresolvedTokens.push(key);
        return full;
      }
      return res.value;
    }
  );

  return {
    text: resolved,
    hasUnresolved: unresolvedTokens.length > 0,
    unresolvedTokens,
  };
}

export function getUnresolvedPlaceholders(elements = [], mappings = {}, headers = []) {
  const placeholders = extractPlaceholders(elements);
  const unresolved = [];
  for (const key of placeholders) {
    const cfg = mappings[key];
    if (!cfg || cfg.type === "unmapped" || cfg.status === "unmapped") {
      unresolved.push({ key, reason: "unmapped" });
    } else if (cfg.status === "invalid") {
      unresolved.push({ key, reason: "invalid" });
    } else if (
      cfg.type !== "fixed" &&
      (cfg.sourceColumns || []).some((col) => headers.length > 0 && !headers.includes(col))
    ) {
      unresolved.push({ key, reason: "invalid" });
    }
  }
  return unresolved;
}
