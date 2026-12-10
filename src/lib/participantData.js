import Papa from "papaparse";
import * as XLSX from "xlsx";
import { CERTIFICATE_FIELDS, SAMPLE_PLACEHOLDER_VALUES } from "./mockData";

export const MAX_DATA_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

const HEADER_ALIASES = {
  full_name: [
    "full_name",
    "fullname",
    "name",
    "participant",
    "participant_name",
    "recipient",
    "recipient_name",
    "student",
    "student_name",
    "attendee",
  ],
  course_name: [
    "course_name",
    "coursename",
    "course",
    "program",
    "program_name",
    "workshop",
    "track",
    "subject",
  ],
  event_name: [
    "event_name",
    "eventname",
    "event",
    "conference",
    "summit",
    "hackathon",
    "session",
  ],
  organization: [
    "organization",
    "organisation",
    "org",
    "issuer",
    "institution",
    "company",
    "academy",
  ],
  date: [
    "date",
    "issue_date",
    "issued_date",
    "completion_date",
    "completed_at",
    "issued_on",
  ],
  certificate_id: [
    "certificate_id",
    "cert_id",
    "credential_id",
    "id",
    "code",
    "serial",
    "reference",
  ],
  signature: [
    "signature",
    "signatory",
    "instructor",
    "director",
    "signer",
  ],
};

function normalizeHeader(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function cleanRowsAndHeaders(rawHeaders, rawRows) {
  const headers = rawHeaders
    .map((h, idx) => {
      const trimmed = String(h ?? "").trim();
      return trimmed || `Column_${idx + 1}`;
    })
    .filter((h, idx, arr) => arr.indexOf(h) === idx || h !== "");

  // Ensure unique header names
  const seen = new Map();
  const uniqueHeaders = headers.map((h) => {
    const count = seen.get(h) || 0;
    seen.set(h, count + 1);
    return count === 0 ? h : `${h}_${count + 1}`;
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
      const strVal = val === null || val === undefined ? "" : String(val).trim();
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

    if (result.errors && result.errors.length > 0 && result.data.length === 0) {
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

export function extractPlaceholders(elements = []) {
  const tokens = new Set();
  const regex = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
  for (const el of elements) {
    if (!el.text) continue;
    let match;
    while ((match = regex.exec(el.text)) !== null) {
      tokens.add(match[1]);
    }
  }
  return Array.from(tokens);
}

export function suggestColumnMappings(headers = [], elements = []) {
  const mappings = {};
  const templateTokens = extractPlaceholders(elements);
  const allTargetKeys = Array.from(
    new Set([
      ...CERTIFICATE_FIELDS.map((f) => f.key),
      ...templateTokens,
    ])
  );

  for (const header of headers) {
    const norm = normalizeHeader(header);
    let matchedKey = "";

    // 1. Exact match to standard or template token
    if (allTargetKeys.includes(norm)) {
      matchedKey = norm;
    } else {
      // 2. Alias match
      for (const [fieldKey, aliases] of Object.entries(HEADER_ALIASES)) {
        if (aliases.includes(norm)) {
          matchedKey = fieldKey;
          break;
        }
      }
    }

    if (matchedKey && !Object.values(mappings).includes(matchedKey)) {
      mappings[header] = matchedKey;
    }
  }

  return mappings;
}

export function resolvePlaceholderText(
  text,
  record = null,
  mappings = {},
  useSampleFallback = false
) {
  if (!text) return "";

  if (!record) {
    if (!useSampleFallback) return text;
    let sampleResult = text;
    for (const [token, value] of Object.entries(SAMPLE_PLACEHOLDER_VALUES)) {
      sampleResult = sampleResult.replaceAll(token, value);
    }
    return sampleResult;
  }

  // Build reverse lookup: targetFieldKey -> spreadsheetColumnName
  const fieldToColumn = {};
  for (const [column, fieldKey] of Object.entries(mappings || {})) {
    if (fieldKey) {
      fieldToColumn[fieldKey] = column;
    }
  }

  return text.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (full, key) => {
    const mappedCol = fieldToColumn[key];
    if (mappedCol && record[mappedCol] !== undefined && record[mappedCol] !== "") {
      return String(record[mappedCol]);
    }
    if (record[key] !== undefined && record[key] !== "") {
      return String(record[key]);
    }
    return full;
  });
}

export function validateParticipantRecords(headers, rows, mappings, elements) {
  const activeTokens = extractPlaceholders(elements);
  const mappedFields = new Set(Object.values(mappings || {}).filter(Boolean));
  const unmappedTokens = activeTokens.filter((token) => !mappedFields.has(token));

  const mappedColumns = Object.entries(mappings || {})
    .filter(([, field]) => Boolean(field))
    .map(([col]) => col);

  let missingCellCount = 0;
  const invalidRowIndices = new Set();

  rows.forEach((row, idx) => {
    let rowHasMissing = false;
    for (const col of mappedColumns) {
      if (!row[col] || String(row[col]).trim() === "") {
        missingCellCount += 1;
        rowHasMissing = true;
      }
    }
    if (rowHasMissing) {
      invalidRowIndices.add(idx);
    }
  });

  return {
    totalRecords: rows.length,
    totalColumns: headers.length,
    unmappedTokens,
    missingCellCount,
    invalidRowCount: invalidRowIndices.size,
    invalidRowIndices,
  };
}

export function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function exportParsedDataAsCsv(headers, rows, filename = "participants.csv") {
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
