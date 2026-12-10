import Papa from "papaparse";
import * as XLSX from "xlsx";
import {
  evaluateMapping,
  validateMappingConfig,
} from "./mapping/mappingEngine";
import { generateMappingSuggestions } from "./mapping/mappingSuggestions";
import { extractPlaceholders } from "./mapping/placeholderParser";
import {
  getUnresolvedPlaceholders,
  resolveCertificateText,
} from "./mapping/participantPreview";

export { extractPlaceholders };

export const MAX_DATA_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

function cleanRowsAndHeaders(rawHeaders, rawRows) {
  const baseHeaders = rawHeaders.map((h, idx) => {
    const trimmed = String(h ?? "").trim();
    return trimmed || `Column_${idx + 1}`;
  });

  // Ensure unique header keys while preserving duplicate column distinction
  const seen = new Map();
  const uniqueHeaders = baseHeaders.map((h) => {
    const count = seen.get(h) || 0;
    seen.set(h, count + 1);
    return count === 0 ? h : `${h} (${count + 1})`;
  });

  const rows = [];
  for (const row of rawRows) {
    if (!row || typeof row !== "object") continue;
    const cleaned = {};
    let hasNonEmpty = false;
    uniqueHeaders.forEach((header, idx) => {
      const rawKey = rawHeaders[idx];
      const val = Array.isArray(row)
        ? row[idx]
        : row[rawKey] ?? row[header] ?? "";
      const strVal =
        val === null || val === undefined ? "" : String(val).trim();
      if (strVal !== "") hasNonEmpty = true;
      cleaned[header] = strVal;
    });
    if (hasNonEmpty) {
      rows.push(cleaned);
    }
  }

  return { headers: uniqueHeaders, rows };
}

export function validateDataFile(file) {
  if (!file) return "No file selected.";
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!["csv", "xlsx", "xls"].includes(ext)) {
    return "Unsupported file format. Please upload a .csv, .xlsx, or .xls file.";
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_DATA_FILE_BYTES) {
    return "File exceeds the 15 MB browser processing limit.";
  }
  return null;
}

export function parseSheetFromWorkbook(workbook, sheetName) {
  const targetSheet = sheetName || workbook.SheetNames[0];
  const worksheet = workbook.Sheets[targetSheet];
  if (!worksheet) {
    throw new Error(`Worksheet "${targetSheet}" could not be read.`);
  }

  const matrix = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: "",
    blankrows: false,
  });

  if (!matrix || matrix.length === 0) {
    throw new Error(`Worksheet "${targetSheet}" contains no data.`);
  }

  const rawHeaders = matrix[0].map((cell) => String(cell ?? "").trim());
  const dataRows = matrix.slice(1);
  if (rawHeaders.every((h) => h === "")) {
    throw new Error("Could not detect column headers in the first row.");
  }

  const { headers, rows } = cleanRowsAndHeaders(rawHeaders, dataRows);
  if (rows.length === 0) {
    throw new Error("Headers were found, but no participant records exist.");
  }

  return {
    activeSheet: targetSheet,
    sheets: workbook.SheetNames,
    headers,
    rows,
  };
}

export async function parseParticipantFile(file) {
  const validationError = validateDataFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const ext = file.name.split(".").pop()?.toLowerCase() || "";

  if (ext === "csv") {
    const text = await file.text();
    const result = Papa.parse(text, {
      header: false,
      skipEmptyLines: "greedy",
    });

    if (
      result.errors &&
      result.errors.length > 0 &&
      result.data.length === 0
    ) {
      throw new Error(result.errors[0].message || "Malformed CSV file.");
    }

    const matrix = result.data || [];
    if (matrix.length === 0) {
      throw new Error("CSV file contains no rows.");
    }

    const rawHeaders = matrix[0].map((cell) => String(cell ?? "").trim());
    if (rawHeaders.every((h) => h === "")) {
      throw new Error("Could not detect column headers in the CSV file.");
    }

    const { headers, rows } = cleanRowsAndHeaders(rawHeaders, matrix.slice(1));
    if (rows.length === 0) {
      throw new Error("CSV headers found, but no participant rows exist.");
    }

    return {
      fileName: file.name,
      fileSize: file.size,
      fileType: "csv",
      sheets: [],
      activeSheet: null,
      headers,
      rows,
    };
  }

  // Excel (.xlsx / .xls) via SheetJS
  const buffer = await file.arrayBuffer();
  let workbook;
  try {
    workbook = XLSX.read(buffer, { type: "array" });
  } catch {
    throw new Error("Malformed or unreadable Excel workbook.");
  }

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error("Excel workbook has no worksheets.");
  }

  const parsed = parseSheetFromWorkbook(workbook, workbook.SheetNames[0]);
  return {
    fileName: file.name,
    fileSize: file.size,
    fileType: ext,
    sheets: parsed.sheets,
    activeSheet: parsed.activeSheet,
    headers: parsed.headers,
    rows: parsed.rows,
    workbookBuffer: buffer,
  };
}

export function suggestColumnMappings(headers = [], elements = [], existing = {}) {
  const placeholders = extractPlaceholders(elements);
  return generateMappingSuggestions(placeholders, headers, existing);
}

export function resolvePlaceholderText(
  text,
  record = null,
  mappings = {},
  useSampleFallback = false,
  headers = []
) {
  return resolveCertificateText(
    text,
    record,
    mappings,
    headers,
    useSampleFallback
  ).text;
}

export function validateParticipantRecords(
  headers = [],
  rows = [],
  mappings = {},
  elements = []
) {
  const unresolved = getUnresolvedPlaceholders(elements, mappings, headers);
  const placeholders = extractPlaceholders(elements);

  const activeMappedConfigs = placeholders
    .map((key) => ({ key, cfg: mappings[key] }))
    .filter(
      ({ cfg }) =>
        cfg &&
        cfg.type !== "unmapped" &&
        validateMappingConfig(cfg, headers) !== "invalid"
    );

  let missingCellCount = 0;
  const invalidRowIndices = new Set();

  // Duplicate identifier detection (certificate_id or email)
  const idConfig = mappings.certificate_id;
  const idSeen = new Map();
  const duplicateRowIndices = new Set();

  rows.forEach((row, idx) => {
    let rowHasMissing = false;
    for (const { cfg } of activeMappedConfigs) {
      const res = evaluateMapping(cfg, row, headers);
      if (res.isMissing && !res.isFallback) {
        missingCellCount += 1;
        rowHasMissing = true;
      }
    }
    if (rowHasMissing) {
      invalidRowIndices.add(idx);
    }

    if (idConfig && idConfig.type !== "unmapped") {
      const idVal = evaluateMapping(idConfig, row, headers).value;
      if (idVal) {
        if (idSeen.has(idVal)) {
          duplicateRowIndices.add(idSeen.get(idVal));
          duplicateRowIndices.add(idx);
        } else {
          idSeen.set(idVal, idx);
        }
      }
    }
  });

  return {
    totalRecords: rows.length,
    totalColumns: headers.length,
    unresolvedPlaceholders: unresolved,
    missingCellCount,
    invalidRowCount: invalidRowIndices.size,
    invalidRowIndices,
    duplicateIdCount: duplicateRowIndices.size,
    duplicateRowIndices,
  };
}

export function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function exportParsedDataAsCsv(
  headers,
  rows,
  filename = "participants.csv"
) {
  const data = rows.map((row) => headers.map((h) => row[h] ?? ""));
  const csv = Papa.unparse({ fields: headers, data });
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
