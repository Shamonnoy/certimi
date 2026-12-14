import { normalizeName, resolveCanonicalField } from "./mapping/columnNormalizer";

export const DEFAULT_ID_CONFIG = {
  method: "sequential", // 'sequential' | 'random' | 'uuid' | 'manual'
  prefix: "CERT",
  startNumber: 1,
  digits: 3,
  includeYear: true,
  year: new Date().getFullYear(),
  separator: "-", // '-' | '_' | '' | 'custom'
  customSeparator: "",
  customFormat: "", // Optional tokens: {PREFIX}, {YEAR}, {NUM}, {RAND}
  randomLength: 6,
};

export const GENERATED_ID_COLUMN_NAME = "Certificate ID";

export function resolveIdSeparator(separator, customSeparator = "") {
  if (separator === "custom") return customSeparator ?? "";
  return separator ?? "-";
}

export function detectCertificateIdColumn(headers = []) {
  for (const header of headers) {
    const canonical = resolveCanonicalField(normalizeName(header));
    if (canonical === "certificate_id") {
      return header;
    }
  }
  return null;
}

function generateRandomAlphanumeric(length = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Avoid ambiguous 0/O, 1/I
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

function generateUuidV4() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().toUpperCase();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx"
    .replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === "x" ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    })
    .toUpperCase();
}

function withUniqueCustomFormat(config) {
  const baseCfg = { ...DEFAULT_ID_CONFIG, ...(config || {}) };
  const trimmedFormat = (baseCfg.customFormat || "").trim();
  const hasUniqueToken =
    trimmedFormat.includes("{NUM}") || trimmedFormat.includes("{RAND}");
  if (baseCfg.method !== "uuid" && trimmedFormat !== "" && !hasUniqueToken) {
    const sep =
      resolveIdSeparator(baseCfg.separator, baseCfg.customSeparator) || "-";
    return {
      ...baseCfg,
      customFormat: `${trimmedFormat}${sep}{NUM}`,
    };
  }
  return baseCfg;
}

export function formatSingleCertificateId(config, sequenceIndex = 0) {
  const cfg = withUniqueCustomFormat(config);

  if (cfg.method === "uuid") {
    return generateUuidV4();
  }

  const sep = resolveIdSeparator(cfg.separator, cfg.customSeparator);
  const prefix = String(cfg.prefix || "").trim();
  const yearStr = cfg.includeYear ? String(cfg.year || new Date().getFullYear()) : "";
  const numVal = Math.max(0, Number(cfg.startNumber ?? 1)) + sequenceIndex;
  const paddedNum = String(numVal).padStart(
    Math.max(1, Math.min(10, Number(cfg.digits || 3))),
    "0"
  );
  const randToken = generateRandomAlphanumeric(
    Math.max(4, Math.min(12, Number(cfg.randomLength || 6)))
  );

  // Custom format template support, e.g. "{PREFIX}-{YEAR}-{NUM}" or "{PREFIX}_{NUM}"
  if (cfg.customFormat && cfg.customFormat.trim() !== "") {
    return cfg.customFormat
      .trim()
      .replaceAll("{PREFIX}", prefix)
      .replaceAll("{YEAR}", yearStr)
      .replaceAll("{NUM}", paddedNum)
      .replaceAll("{RAND}", randToken);
  }

  const parts = [];
  if (prefix) parts.push(prefix);
  if (yearStr) parts.push(yearStr);

  if (cfg.method === "random") {
    parts.push(randToken);
  } else {
    parts.push(paddedNum);
  }

  return parts.join(sep);
}

export function previewCertificateIdSample(config) {
  const cfg = withUniqueCustomFormat(config);
  if (cfg.method === "manual") {
    return "Uses uploaded column";
  }
  return formatSingleCertificateId(cfg, 0);
}

export function generateIdsForDataset(
  rows = [],
  headers = [],
  config = DEFAULT_ID_CONFIG,
  options = {}
) {
  const {
    targetColumn = GENERATED_ID_COLUMN_NAME,
    targetIndices = null, // null = all rows, Set/Array = only selected indices
    preserveExisting = false, // if true, only fill empty IDs
  } = options;

  const cfg = withUniqueCustomFormat(config);
  const nextHeaders = headers.includes(targetColumn)
    ? [...headers]
    : [...headers, targetColumn];

  const targetSet = targetIndices ? new Set(targetIndices) : null;

  // Track existing IDs from non-targeted rows to guarantee zero conflicts/duplicates
  const usedIds = new Set();
  rows.forEach((row, idx) => {
    const shouldReplace =
      (!targetSet || targetSet.has(idx)) &&
      (!preserveExisting || !row[targetColumn]);
    if (!shouldReplace && row[targetColumn]) {
      usedIds.add(String(row[targetColumn]).trim());
    }
  });

  let seqCursor = 0;
  const nextRows = rows.map((row, idx) => {
    const shouldGenerate =
      (!targetSet || targetSet.has(idx)) &&
      (!preserveExisting || !String(row[targetColumn] || "").trim());

    if (!shouldGenerate) {
      return row;
    }

    let candidate = "";
    let attempts = 0;
    do {
      candidate = formatSingleCertificateId(cfg, seqCursor);
      seqCursor += 1;
      attempts += 1;
    } while (usedIds.has(candidate) && attempts < 10000);

    usedIds.add(candidate);
    return {
      ...row,
      [targetColumn]: candidate,
    };
  });

  return {
    headers: nextHeaders,
    rows: nextRows,
    idColumn: targetColumn,
  };
}

export function validateCertificateIds(rows = [], idColumn = null) {
  if (!idColumn) {
    return {
      hasColumn: false,
      emptyCount: rows.length,
      duplicateCount: 0,
      invalidFormatCount: 0,
      emptyIndices: new Set(),
      duplicateIndices: new Set(),
      invalidFormatIndices: new Set(),
    };
  }

  const seen = new Map();
  const emptyIndices = new Set();
  const duplicateIndices = new Set();
  const invalidFormatIndices = new Set();

  rows.forEach((row, idx) => {
    const raw = row[idColumn];
    const val = raw === null || raw === undefined ? "" : String(raw).trim();

    if (!val) {
      emptyIndices.add(idx);
      return;
    }

    // Valid ID: non-empty, no internal whitespace/control chars
    if (/\s/.test(val) || val.length < 1) {
      invalidFormatIndices.add(idx);
    }

    if (seen.has(val)) {
      duplicateIndices.add(seen.get(val));
      duplicateIndices.add(idx);
    } else {
      seen.set(val, idx);
    }
  });

  return {
    hasColumn: true,
    emptyCount: emptyIndices.size,
    duplicateCount: duplicateIndices.size,
    invalidFormatCount: invalidFormatIndices.size,
    emptyIndices,
    duplicateIndices,
    invalidFormatIndices,
  };
}
