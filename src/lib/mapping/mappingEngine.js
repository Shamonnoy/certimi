import { formatValue } from "./valueFormatter";

export const DEFAULT_FORMATTING = {
  trim: true,
  textCase: "none",
  dateFormat: "none",
  numberFormat: "none",
  prefix: "",
  suffix: "",
};

export function createEmptyMapping(overrides = {}) {
  return {
    type: overrides.type || "unmapped",
    status: overrides.status || "unmapped",
    sourceColumns: overrides.sourceColumns || [],
    separator: overrides.separator || "space",
    customSeparator: overrides.customSeparator || "",
    itemPrefix: overrides.itemPrefix || "",
    itemSuffix: overrides.itemSuffix || "",
    fixedText: overrides.fixedText || "",
    expressionOp: overrides.expressionOp || "concat",
    fallback: overrides.fallback || "",
    formatting: {
      ...DEFAULT_FORMATTING,
      ...(overrides.formatting || {}),
    },
    userDefined: Boolean(overrides.userDefined),
  };
}

export function resolveSeparatorString(separator, customSeparator = "") {
  switch (separator) {
    case "space":
      return " ";
    case "comma":
      return ", ";
    case "hyphen":
      return " - ";
    case "none":
      return "";
    case "custom":
      return customSeparator ?? "";
    default:
      return " ";
  }
}

export function validateMappingConfig(config, headers = []) {
  if (!config || config.type === "unmapped") {
    return "unmapped";
  }
  if (config.type === "fixed") {
    return config.fixedText !== undefined && String(config.fixedText).trim() !== ""
      ? "mapped"
      : "invalid";
  }

  const cols = config.sourceColumns || [];
  if (cols.length === 0) {
    return "unmapped";
  }

  if (headers.length > 0) {
    const headerSet = new Set(headers);
    const hasMissingCol = cols.some((col) => !headerSet.has(col));
    if (hasMissingCol) {
      return "invalid";
    }
  }

  return config.status === "suggested" && !config.userDefined
    ? "suggested"
    : "mapped";
}

function runSafeExpression(op, values, sep) {
  const nonEmpty = values.filter((v) => v !== "");
  if (nonEmpty.length === 0) return "";

  switch (op) {
    case "initials":
      return nonEmpty
        .map((v) =>
          v
            .split(/\s+/)
            .filter(Boolean)
            .map((w) => `${w.charAt(0).toUpperCase()}.`)
            .join("")
        )
        .join(sep);
    case "first_word":
      return nonEmpty[0].split(/\s+/)[0] || "";
    case "coalesce":
      return nonEmpty[0];
    case "concat":
    default:
      return nonEmpty.join(sep);
  }
}

export function evaluateMapping(config, record, headers = []) {
  if (!config || config.type === "unmapped") {
    return {
      value: "",
      isUnmapped: true,
      isInvalid: false,
      isMissing: false,
      isFallback: false,
    };
  }

  const effectiveStatus = validateMappingConfig(config, headers);
  if (effectiveStatus === "invalid") {
    const fb = config.fallback ? String(config.fallback) : "";
    return {
      value: fb,
      isUnmapped: false,
      isInvalid: true,
      isMissing: true,
      isFallback: Boolean(fb),
    };
  }

  if (config.type === "fixed") {
    const formatted = formatValue(config.fixedText || "", config.formatting);
    return {
      value: formatted || config.fallback || "",
      isUnmapped: false,
      isInvalid: false,
      isMissing: !formatted,
      isFallback: !formatted && Boolean(config.fallback),
    };
  }

  const cols = config.sourceColumns || [];
  if (!record || cols.length === 0) {
    const fb = config.fallback ? String(config.fallback) : "";
    return {
      value: fb,
      isUnmapped: cols.length === 0,
      isInvalid: false,
      isMissing: true,
      isFallback: Boolean(fb),
    };
  }

  const sep = resolveSeparatorString(config.separator, config.customSeparator);
  const itemPrefix = config.itemPrefix || "";
  const itemSuffix = config.itemSuffix || "";

  let rawResult = "";
  if (config.type === "single") {
    const raw = record[cols[0]];
    rawResult = raw !== undefined && raw !== null ? String(raw).trim() : "";
  } else {
    const rawParts = cols.map((col) => {
      const val = record[col];
      const str = val !== undefined && val !== null ? String(val).trim() : "";
      return str ? `${itemPrefix}${str}${itemSuffix}` : "";
    });
    if (config.type === "expression") {
      rawResult = runSafeExpression(config.expressionOp, rawParts, sep);
    } else {
      rawResult = rawParts.filter(Boolean).join(sep);
    }
  }

  const formatted = formatValue(rawResult, config.formatting);
  if (formatted !== "") {
    return {
      value: formatted,
      isUnmapped: false,
      isInvalid: false,
      isMissing: false,
      isFallback: false,
    };
  }

  const fallbackVal = config.fallback ? String(config.fallback) : "";
  return {
    value: fallbackVal,
    isUnmapped: false,
    isInvalid: false,
    isMissing: true,
    isFallback: Boolean(fallbackVal),
  };
}

export function isLegacyColumnFirstMapping(raw) {
  if (!raw || typeof raw !== "object") return false;
  const values = Object.values(raw);
  if (values.length === 0) return false;
  return values.every((v) => typeof v === "string");
}

export function migrateLegacyMappings(rawMappings, headers = []) {
  if (!rawMappings || typeof rawMappings !== "object") return {};
  if (!isLegacyColumnFirstMapping(rawMappings)) {
    const normalized = {};
    for (const [key, cfg] of Object.entries(rawMappings)) {
      if (!cfg || typeof cfg !== "object") continue;
      const merged = createEmptyMapping(cfg);
      merged.status = validateMappingConfig(merged, headers);
      normalized[key] = merged;
    }
    return normalized;
  }

  // Convert legacy { [colName]: placeholderKey } -> { [placeholderKey]: MappingConfig }
  const next = {};
  for (const [colName, placeholderKey] of Object.entries(rawMappings)) {
    if (!placeholderKey) continue;
    next[placeholderKey] = createEmptyMapping({
      type: "single",
      status: headers.length === 0 || headers.includes(colName) ? "mapped" : "invalid",
      sourceColumns: [colName],
      userDefined: true,
    });
  }
  return next;
}
