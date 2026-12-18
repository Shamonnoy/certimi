"use client";

import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  exportParsedDataAsCsv,
  extractPlaceholders,
  formatBytes,
  parseParticipantFile,
  parseSheetFromWorkbook,
  suggestColumnMappings,
  validateParticipantRecords,
} from "@/lib/participantData";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createEmptyMapping,
  evaluateMapping,
  validateMappingConfig,
} from "@/lib/mapping/mappingEngine";
import {
  DEFAULT_ID_CONFIG,
  GENERATED_ID_COLUMN_NAME,
  detectCertificateIdColumn,
  generateIdsForDataset,
  validateCertificateIds,
} from "@/lib/certificateIdGenerator";
import MappingEditorModal from "./MappingEditorModal";
import CertificateIdPanel from "./CertificateIdPanel";

const PAGE_SIZE = 15;

const STATUS_BADGE = {
  mapped: {
    label: "Mapped",
    classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  suggested: {
    label: "Suggested",
    classes: "bg-[#4F46E5]/15 text-[#A5B4FC] border-[#4F46E5]/35",
  },
  unmapped: {
    label: "Unmapped",
    classes: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  invalid: {
    label: "Invalid",
    classes: "bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/35",
  },
};

function getMappingTypeLabel(cfg) {
  if (!cfg || cfg.type === "unmapped") return "Unmapped";
  switch (cfg.type) {
    case "single":
      return "Single column";
    case "composite":
      return "Combined columns";
    case "fixed":
      return "Fixed text";
    case "expression":
      return `Operation (${cfg.expressionOp || "concat"})`;
    default:
      return "Unmapped";
  }
}

export default function DataPanel({
  dataset,
  columnMappings = {},
  selectedRecordIndex = 0,
  selectedRowIndices: controlledSelectedRows,
  onChangeSelectedRowIndices,
  elements = [],
  editingPlaceholderKey = null,
  onOpenMappingEditor,
  onCloseMappingEditor,
  onAddCustomPlaceholder,
  onDatasetLoaded,
  onUpdateDataset,
  onRemoveDataset,
  onChangeMappings,
  onSelectRecordIndex,
  onUpdateRecordCell,
}) {
  const fileInputRef = useRef(null);
  const workbookBufferRef = useRef(null);

  const [dragActive, setDragActive] = useState(false);
  const [hasWorkbookBuffer, setHasWorkbookBuffer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [customFieldName, setCustomFieldName] = useState("");
  const [localSelectedRowIndices, setLocalSelectedRowIndices] = useState([]);
  const selectedRowIndices = controlledSelectedRows ?? localSelectedRowIndices;
  const setSelectedRowIndices =
    onChangeSelectedRowIndices ?? setLocalSelectedRowIndices;

  const templatePlaceholders = useMemo(
    () => extractPlaceholders(elements),
    [elements]
  );

  const allPlaceholders = useMemo(() => {
    const set = new Set(templatePlaceholders);
    for (const key of Object.keys(columnMappings || {})) {
      if (columnMappings[key] && columnMappings[key].type !== "unmapped") {
        set.add(key);
      }
    }
    return Array.from(set);
  }, [templatePlaceholders, columnMappings]);

  const idConfig = dataset?.idConfig || DEFAULT_ID_CONFIG;
  const activeIdColumn =
    dataset?.activeIdColumn ||
    detectCertificateIdColumn(dataset?.headers || []) ||
    null;

  const idValidation = useMemo(() => {
    if (!dataset) return null;
    return validateCertificateIds(dataset.rows, activeIdColumn);
  }, [dataset, activeIdColumn]);

  const validation = useMemo(() => {
    if (!dataset) return null;
    return validateParticipantRecords(
      dataset.headers,
      dataset.rows,
      columnMappings,
      elements
    );
  }, [dataset, columnMappings, elements]);

  const filteredRows = useMemo(() => {
    if (!dataset) return [];
    const q = searchQuery.trim().toLowerCase();
    return dataset.rows
      .map((row, originalIndex) => ({ row, originalIndex }))
      .filter(({ row }) => {
        if (!q) return true;
        return dataset.headers.some((h) =>
          String(row[h] ?? "").toLowerCase().includes(q)
        );
      });
  }, [dataset, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = filteredRows.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE
  );

  const processFile = async (file) => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const parsed = await parseParticipantFile(file);
      workbookBufferRef.current = parsed.workbookBuffer || null;
      setHasWorkbookBuffer(Boolean(parsed.workbookBuffer));

      const detectedCol = detectCertificateIdColumn(parsed.headers);
      let finalHeaders = parsed.headers;
      let finalRows = parsed.rows;
      let nextIdConfig = { ...DEFAULT_ID_CONFIG };
      let nextActiveIdCol = detectedCol;

      if (detectedCol) {
        // Existing Certificate ID column found: preserve existing IDs by default
        nextIdConfig = { ...DEFAULT_ID_CONFIG, method: "manual" };
      } else {
        // No ID column found: auto-generate sequential IDs into "Certificate ID"
        const generated = generateIdsForDataset(
          parsed.rows,
          parsed.headers,
          DEFAULT_ID_CONFIG,
          { targetColumn: GENERATED_ID_COLUMN_NAME }
        );
        finalHeaders = generated.headers;
        finalRows = generated.rows;
        nextActiveIdCol = generated.idColumn;
      }

      const cleanDataset = {
        fileName: parsed.fileName,
        fileSize: parsed.fileSize,
        fileType: parsed.fileType,
        sheets: parsed.sheets,
        activeSheet: parsed.activeSheet,
        headers: finalHeaders,
        rows: finalRows,
        idConfig: nextIdConfig,
        detectedOriginalIdColumn: detectedCol,
        activeIdColumn: nextActiveIdCol,
      };
      const suggested = suggestColumnMappings(
        finalHeaders,
        elements,
        columnMappings
      );
      if (nextActiveIdCol && !columnMappings.certificate_id?.userDefined) {
        suggested.certificate_id = createEmptyMapping({
          type: "single",
          status: "mapped",
          sourceColumns: [nextActiveIdCol],
          userDefined: false,
        });
      }
      setPage(0);
      setSearchQuery("");
      setSelectedRowIndices([]);
      onDatasetLoaded(cleanDataset, suggested);
    } catch (err) {
      setError(err.message || "Unable to parse participant file.");
    } finally {
      setLoading(false);
    }
  };

  const handleSheetChange = (nextSheetName) => {
    const buffer = workbookBufferRef.current;
    if (!buffer || !dataset) return;
    setError(null);
    try {
      const workbook = XLSX.read(buffer, { type: "array" });
      const parsed = parseSheetFromWorkbook(workbook, nextSheetName);
      const detectedCol = detectCertificateIdColumn(parsed.headers);
      let finalHeaders = parsed.headers;
      let finalRows = parsed.rows;
      let nextIdConfig = { ...DEFAULT_ID_CONFIG };
      let nextActiveIdCol = detectedCol;

      if (detectedCol) {
        nextIdConfig = { ...DEFAULT_ID_CONFIG, method: "manual" };
      } else {
        const generated = generateIdsForDataset(
          parsed.rows,
          parsed.headers,
          DEFAULT_ID_CONFIG,
          { targetColumn: GENERATED_ID_COLUMN_NAME }
        );
        finalHeaders = generated.headers;
        finalRows = generated.rows;
        nextActiveIdCol = generated.idColumn;
      }

      const nextDataset = {
        ...dataset,
        activeSheet: parsed.activeSheet,
        sheets: parsed.sheets,
        headers: finalHeaders,
        rows: finalRows,
        idConfig: nextIdConfig,
        detectedOriginalIdColumn: detectedCol,
        activeIdColumn: nextActiveIdCol,
      };
      const suggested = suggestColumnMappings(
        finalHeaders,
        elements,
        columnMappings
      );
      if (nextActiveIdCol && !columnMappings.certificate_id?.userDefined) {
        suggested.certificate_id = createEmptyMapping({
          type: "single",
          status: "mapped",
          sourceColumns: [nextActiveIdCol],
          userDefined: false,
        });
      }
      setPage(0);
      setSelectedRowIndices([]);
      onDatasetLoaded(nextDataset, suggested);
    } catch (err) {
      setError(err.message || "Failed to switch worksheet.");
    }
  };

  const handleSaveSingleMapping = (key, nextConfig) => {
    onChangeMappings({
      ...columnMappings,
      [key]: nextConfig,
    });
  };

  const handleClearMapping = (key) => {
    onChangeMappings({
      ...columnMappings,
      [key]: createEmptyMapping({ type: "unmapped", status: "unmapped" }),
    });
  };

  const handleConfirmSuggestion = (key) => {
    const existing = columnMappings[key];
    if (!existing) return;
    onChangeMappings({
      ...columnMappings,
      [key]: {
        ...existing,
        status: "mapped",
        userDefined: true,
      },
    });
  };

  const handleCreateCustomField = (e) => {
    e.preventDefault();
    const clean = customFieldName
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "_")
      .replace(/[^a-z0-9_.-]/g, "");
    if (!clean) return;
    onAddCustomPlaceholder(clean);
    setCustomFieldName("");
  };

  const filePicker = (
    <input
      ref={fileInputRef}
      type="file"
      accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        processFile(file);
      }}
      className="hidden"
    />
  );

  // Empty Upload View
  if (!dataset) {
    return (
      <div className="space-y-4">
        {filePicker}
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
            Participant Data
          </h2>
          <p className="mt-1 text-[11px] text-[#737373] leading-relaxed">
            Import a CSV or Excel spreadsheet locally in your browser to map
            columns and preview personalized certificates.
          </p>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            const file = e.dataTransfer.files?.[0];
            processFile(file);
          }}
          className={`flex flex-col items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center transition-colors ${
            dragActive
              ? "border-[#4F46E5] bg-[#4F46E5]/10"
              : "border-[#262626] bg-[#1A1A1A]"
          }`}
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#141414] border border-[#262626] text-[#818CF8]">
            <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="text-xs font-medium text-[#FAFAFA]">
            {loading ? "Parsing spreadsheet..." : "Drop CSV or Excel file here"}
          </p>
          <p className="mt-1 text-[11px] text-[#A3A3A3]">
            Supports .csv, .xlsx, .xls up to 15 MB
          </p>

          <button
            type="button"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 text-xs font-medium text-white hover:bg-[#4338CA] disabled:opacity-50 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{loading ? "Reading..." : "Browse Files"}</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-lg border border-[#262626] bg-[#1A1A1A] p-3 text-[11px] text-[#A3A3A3] space-y-1">
          <p className="font-medium text-[#FAFAFA]">Browser-only privacy</p>
          <p>
            Files are parsed directly in your browser using PapaParse and
            SheetJS. Participant records are never uploaded to any server.
          </p>
        </div>
      </div>
    );
  }

  const totalRecords = dataset.rows.length;
  const safeRecordIdx = Math.max(
    0,
    Math.min(selectedRecordIndex, totalRecords - 1)
  );
  const currentRecord = dataset.rows[safeRecordIdx] || null;

  return (
    <div className="space-y-4">
      {filePicker}

      {/* Uploaded File Summary */}
      <div className="rounded-lg border border-[#262626] bg-[#1A1A1A] p-3 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#818CF8]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#FAFAFA]">
                {dataset.fileName}
              </p>
              <p className="text-[11px] text-[#A3A3A3] tabular-nums">
                {formatBytes(dataset.fileSize)} · {totalRecords} records ·{" "}
                {dataset.headers.length} columns
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Replace dataset"
              aria-label="Replace dataset"
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#262626] bg-[#141414] text-[#A3A3A3] hover:text-[#FAFAFA] cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => {
                workbookBufferRef.current = null;
                setHasWorkbookBuffer(false);
                onRemoveDataset();
              }}
              title="Remove dataset"
              aria-label="Remove dataset"
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#262626] bg-[#141414] text-[#A3A3A3] hover:text-[#F87171] cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Excel Worksheet Selector */}
        {dataset.sheets && dataset.sheets.length > 1 && (
          <label className="block pt-1 border-t border-[#262626]">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-[#A3A3A3] mb-1">
              Worksheet
            </span>
            <select
              value={dataset.activeSheet || dataset.sheets[0]}
              onChange={(e) => handleSheetChange(e.target.value)}
              disabled={!hasWorkbookBuffer}
              className="h-7 w-full rounded border border-[#262626] bg-[#111111] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none disabled:opacity-50"
            >
              {dataset.sheets.map((sheet) => (
                <option key={sheet} value={sheet}>
                  {sheet}
                </option>
              ))}
            </select>
            {!hasWorkbookBuffer && (
              <p className="mt-1 text-[10px] text-[#A3A3A3]">
                Re-upload the Excel workbook to switch worksheets after reload.
              </p>
            )}
          </label>
        )}

        {error && <p className="text-[11px] text-[#FCA5A5]">{error}</p>}
      </div>

      {/* Live Participant Navigator */}
      {totalRecords > 0 && (
        <div className="rounded-lg border border-[#4F46E5]/35 bg-[#4F46E5]/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#FAFAFA]">
              Live Certificate Preview
            </span>
            <span className="text-[11px] font-mono text-[#A5B4FC] tabular-nums">
              Record {safeRecordIdx + 1} of {totalRecords}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectRecordIndex(Math.max(0, safeRecordIdx - 1))}
              disabled={safeRecordIdx <= 0}
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#262626] bg-[#141414] text-[#FAFAFA] disabled:opacity-40 cursor-pointer"
              aria-label="Previous participant"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <select
              value={safeRecordIdx}
              onChange={(e) => onSelectRecordIndex(Number(e.target.value))}
              aria-label="Select participant record"
              className="h-7 flex-1 min-w-0 rounded border border-[#262626] bg-[#141414] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
            >
              {dataset.rows.slice(0, 300).map((row, idx) => {
                const nameEval = columnMappings.full_name
                  ? evaluateMapping(
                      columnMappings.full_name,
                      row,
                      dataset.headers
                    ).value
                  : "";
                const label = nameEval || row[dataset.headers[0]] || `Record ${idx + 1}`;
                return (
                  <option key={idx} value={idx}>
                    #{idx + 1} — {label}
                  </option>
                );
              })}
              {safeRecordIdx >= 300 && currentRecord && (
                <option key={safeRecordIdx} value={safeRecordIdx}>
                  #{safeRecordIdx + 1} —{" "}
                  {(columnMappings.full_name
                    ? evaluateMapping(
                        columnMappings.full_name,
                        currentRecord,
                        dataset.headers
                      ).value
                    : "") ||
                    currentRecord[dataset.headers[0]] ||
                    `Record ${safeRecordIdx + 1}`}
                </option>
              )}
            </select>

            <button
              type="button"
              onClick={() =>
                onSelectRecordIndex(Math.min(totalRecords - 1, safeRecordIdx + 1))
              }
              disabled={safeRecordIdx >= totalRecords - 1}
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#262626] bg-[#141414] text-[#FAFAFA] disabled:opacity-40 cursor-pointer"
              aria-label="Next participant"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Certificate ID Generator */}
      <CertificateIdPanel
        config={idConfig}
        activeIdColumn={activeIdColumn}
        detectedOriginalColumn={dataset.detectedOriginalIdColumn || null}
        idValidation={idValidation}
        selectedRowIndices={selectedRowIndices}
        currentRecordIndex={safeRecordIdx}
        onChangeConfig={(nextCfg) => {
          const applyUpdate = onUpdateDataset || onDatasetLoaded;
          applyUpdate(
            {
              ...dataset,
              idConfig: nextCfg,
            },
            columnMappings
          );
        }}
        onUseExistingColumn={() => {
          const origCol = dataset.detectedOriginalIdColumn;
          if (!origCol) return;
          const nextDataset = {
            ...dataset,
            activeIdColumn: origCol,
            idConfig: { ...idConfig, method: "manual" },
          };
          const nextMappings = {
            ...columnMappings,
            certificate_id: createEmptyMapping({
              type: "single",
              status: "mapped",
              sourceColumns: [origCol],
              userDefined: true,
            }),
          };
          const applyUpdate = onUpdateDataset || onDatasetLoaded;
          applyUpdate(nextDataset, nextMappings);
        }}
        onRegenerateAll={() => {
          const targetColumn = activeIdColumn || GENERATED_ID_COLUMN_NAME;
          const generated = generateIdsForDataset(
            dataset.rows,
            dataset.headers,
            idConfig,
            { targetColumn }
          );
          const nextDataset = {
            ...dataset,
            headers: generated.headers,
            rows: generated.rows,
            activeIdColumn: generated.idColumn,
          };
          const nextMappings = {
            ...columnMappings,
            certificate_id: createEmptyMapping({
              type: "single",
              status: "mapped",
              sourceColumns: [generated.idColumn],
              userDefined: true,
            }),
          };
          const applyUpdate = onUpdateDataset || onDatasetLoaded;
          applyUpdate(nextDataset, nextMappings);
        }}
        onRegenerateSelected={(indices) => {
          const targetColumn = activeIdColumn || GENERATED_ID_COLUMN_NAME;
          const generated = generateIdsForDataset(
            dataset.rows,
            dataset.headers,
            idConfig,
            { targetColumn, targetIndices: indices }
          );
          const nextDataset = {
            ...dataset,
            headers: generated.headers,
            rows: generated.rows,
            activeIdColumn: generated.idColumn,
          };
          const nextMappings = {
            ...columnMappings,
            certificate_id: createEmptyMapping({
              type: "single",
              status: "mapped",
              sourceColumns: [generated.idColumn],
              userDefined: true,
            }),
          };
          const applyUpdate = onUpdateDataset || onDatasetLoaded;
          applyUpdate(nextDataset, nextMappings);
        }}
        onResetConfig={() => {
          const applyUpdate = onUpdateDataset || onDatasetLoaded;
          applyUpdate(
            {
              ...dataset,
              idConfig: { ...DEFAULT_ID_CONFIG },
            },
            columnMappings
          );
        }}
      />

      {/* Unresolved & Validation Summary */}
      {validation &&
        (validation.unresolvedPlaceholders.length > 0 ||
          validation.missingCellCount > 0 ||
          validation.duplicateIdCount > 0) && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200 space-y-1.5">
            {validation.unresolvedPlaceholders.length > 0 && (
              <div>
                <p className="font-medium">Unresolved placeholders:</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {validation.unresolvedPlaceholders.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onOpenMappingEditor(item.key)}
                      className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                    >
                      {`{{${item.key}}}`}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {validation.missingCellCount > 0 && (
              <p>
                {validation.invalidRowCount} record(s) have{" "}
                {validation.missingCellCount} missing mapped value(s).
              </p>
            )}
            {validation.duplicateIdCount > 0 && (
              <p>
                {validation.duplicateIdCount} record(s) share duplicate
                certificate IDs.
              </p>
            )}
          </div>
        )}

      {/* Placeholder-First Mapping Section */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
            Placeholder Mappings
          </h3>
          <button
            type="button"
            onClick={() => {
              const refreshed = suggestColumnMappings(
                dataset.headers,
                elements,
                columnMappings
              );
              onChangeMappings(refreshed);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#818CF8] hover:underline cursor-pointer"
            title="Auto-detect matching & composite columns"
          >
            <Sparkles className="h-3 w-3" />
            <span>Auto-detect</span>
          </button>
        </div>

        {allPlaceholders.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#262626] bg-[#1A1A1A] p-3 text-center text-[11px] text-[#A3A3A3]">
            No {"{{placeholders}}"} detected on the certificate yet. Add a
            placeholder component or create a custom field below.
          </p>
        ) : (
          <div className="space-y-2">
            {allPlaceholders.map((key) => {
              const cfg =
                columnMappings[key] ||
                createEmptyMapping({ type: "unmapped", status: "unmapped" });
              const status = validateMappingConfig(cfg, dataset.headers);
              const badge = STATUS_BADGE[status] || STATUS_BADGE.unmapped;
              const sampleEval = evaluateMapping(
                cfg,
                currentRecord,
                dataset.headers
              );

              return (
                <div
                  key={key}
                  className="rounded-lg border border-[#262626] bg-[#1A1A1A] p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-xs font-semibold text-[#FAFAFA]">
                      {`{{${key}}}`}
                    </span>
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-medium ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="text-[11px] text-[#A3A3A3] space-y-0.5">
                    <p>
                      <span className="text-[#737373]">Type:</span>{" "}
                      {getMappingTypeLabel(cfg)}
                    </p>
                    {cfg.type !== "unmapped" && cfg.type !== "fixed" && (
                      <p className="truncate">
                        <span className="text-[#737373]">Source:</span>{" "}
                        <span className="font-mono text-[#E5E5E5]">
                          {(cfg.sourceColumns || []).join(" + ") || "None"}
                        </span>
                      </p>
                    )}
                    <p className="truncate">
                      <span className="text-[#737373]">Sample:</span>{" "}
                      <span
                        className={
                          sampleEval.isUnmapped
                            ? "text-amber-300"
                            : "text-[#FAFAFA] font-medium"
                        }
                      >
                        {sampleEval.isUnmapped
                          ? "Unmapped"
                          : sampleEval.value || "(Empty)"}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-[#262626]/80">
                    {status === "suggested" && (
                      <button
                        type="button"
                        onClick={() => handleConfirmSuggestion(key)}
                        className="inline-flex h-6 items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 text-[10px] font-medium text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                        <span>Confirm</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenMappingEditor(key)}
                      className="inline-flex h-6 items-center gap-1 rounded border border-[#262626] bg-[#141414] px-2 text-[10px] font-medium text-[#FAFAFA] hover:border-[#4F46E5] hover:text-[#818CF8] cursor-pointer"
                    >
                      <Pencil className="h-2.5 w-2.5" />
                      <span>Edit</span>
                    </button>
                    {cfg.type !== "unmapped" && (
                      <button
                        type="button"
                        onClick={() => handleClearMapping(key)}
                        className="inline-flex h-6 items-center justify-center rounded border border-[#262626] bg-[#141414] px-1.5 text-[10px] text-[#A3A3A3] hover:text-[#F87171] cursor-pointer"
                        title="Clear mapping"
                        aria-label={`Clear mapping for ${key}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Create Custom Placeholder */}
        <form onSubmit={handleCreateCustomField} className="flex items-center gap-1.5 pt-1">
          <input
            type="text"
            value={customFieldName}
            onChange={(e) => setCustomFieldName(e.target.value)}
            placeholder="New custom field (e.g. department)"
            aria-label="New custom placeholder name"
            className="h-7 flex-1 rounded border border-[#262626] bg-[#111111] px-2 text-[11px] text-[#FAFAFA] placeholder:text-[#737373] focus:border-[#4F46E5] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!customFieldName.trim()}
            className="inline-flex h-7 items-center gap-1 rounded border border-[#262626] bg-[#1A1A1A] px-2 text-[11px] font-medium text-[#818CF8] hover:border-[#4F46E5] disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>Add</span>
          </button>
        </form>
      </div>

      {/* Data Preview Table */}
      <div className="space-y-2 pt-1 border-t border-[#262626]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#A3A3A3]">
            Records Preview
          </h3>
          <button
            type="button"
            onClick={() =>
              exportParsedDataAsCsv(
                dataset.headers,
                dataset.rows,
                `${dataset.fileName.replace(/\.[^.]+$/, "")}-edited.csv`
              )
            }
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#818CF8] hover:underline cursor-pointer"
          >
            <Download className="h-3 w-3" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#737373] z-10"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Search participants..."
            aria-label="Search participant records"
            className="h-7 w-full border-[#262626] bg-[#111111] pl-8 pr-2.5 text-xs text-[#FAFAFA] placeholder:text-[#737373]"
          />
        </div>

        {(() => {
          const baseCols = dataset.headers.slice(0, 3);
          const visibleHeaders =
            activeIdColumn && !baseCols.includes(activeIdColumn)
              ? [...baseCols, activeIdColumn]
              : dataset.headers.slice(0, 4);

          return (
            <div className="overflow-x-auto rounded-lg border border-[#262626] bg-[#111111]">
              <Table className="text-[11px]">
                <TableHeader>
                  <TableRow className="border-b border-[#262626] bg-[#1A1A1A] text-[#A3A3A3] hover:bg-[#1A1A1A]">
                    <TableHead className="px-1.5 py-1.5 w-6 h-auto">
                      <Checkbox
                        aria-label="Select all visible rows"
                        checked={
                          pageRows.length > 0 &&
                          pageRows.every((p) =>
                            selectedRowIndices.includes(p.originalIndex)
                          )
                        }
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedRowIndices((prev) =>
                              Array.from(
                                new Set([
                                  ...prev,
                                  ...pageRows.map((p) => p.originalIndex),
                                ])
                              )
                            );
                          } else {
                            const visibleSet = new Set(
                              pageRows.map((p) => p.originalIndex)
                            );
                            setSelectedRowIndices((prev) =>
                              prev.filter((i) => !visibleSet.has(i))
                            );
                          }
                        }}
                      />
                    </TableHead>
                    <TableHead className="px-1.5 py-1.5 font-medium w-8 h-auto text-[#A3A3A3]">
                      #
                    </TableHead>
                    {visibleHeaders.map((h) => (
                      <TableHead
                        key={h}
                        className="px-2 py-1.5 font-medium truncate max-w-[90px] h-auto text-[#A3A3A3]"
                        title={h}
                      >
                        {h}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-[#262626]">
                  {pageRows.map(({ row, originalIndex }) => {
                    const isSelected = originalIndex === safeRecordIdx;
                    const isChecked = selectedRowIndices.includes(originalIndex);
                    const isInvalid =
                      validation?.invalidRowIndices.has(originalIndex);
                    const isDup =
                      validation?.duplicateRowIndices.has(originalIndex) ||
                      idValidation?.duplicateIndices.has(originalIndex);
                    const isIdEmpty =
                      idValidation?.emptyIndices.has(originalIndex);
                    const isIdBadFormat =
                      idValidation?.invalidFormatIndices.has(originalIndex);

                    return (
                      <TableRow
                        key={originalIndex}
                        onClick={() => onSelectRecordIndex(originalIndex)}
                        className={`cursor-pointer border-b-0 transition-colors ${
                          isSelected
                            ? "bg-[#4F46E5]/15 text-[#FAFAFA] hover:bg-[#4F46E5]/20"
                            : "text-[#E5E5E5] hover:bg-[#1A1A1A]"
                        }`}
                      >
                        <TableCell
                          className="px-1.5 py-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={isChecked}
                            aria-label={`Select row ${originalIndex + 1}`}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedRowIndices((prev) =>
                                  Array.from(new Set([...prev, originalIndex]))
                                );
                              } else {
                                setSelectedRowIndices((prev) =>
                                  prev.filter((i) => i !== originalIndex)
                                );
                              }
                            }}
                          />
                        </TableCell>
                        <TableCell className="px-1.5 py-1.5 font-mono text-[10px] text-[#737373] whitespace-nowrap">
                          {originalIndex + 1}
                          {(isInvalid || isIdEmpty || isIdBadFormat) && (
                            <span
                              className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400"
                              title="Missing or invalid field"
                            />
                          )}
                          {isDup && (
                            <span
                              className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-[#F87171]"
                              title="Duplicate certificate ID"
                            />
                          )}
                        </TableCell>
                        {visibleHeaders.map((header) => {
                          const val = row[header] ?? "";
                          const isIdCell = header === activeIdColumn;
                          return (
                            <TableCell key={header} className="px-1.5 py-1 max-w-[110px]">
                              <input
                                type="text"
                                value={val}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectRecordIndex(originalIndex);
                                }}
                                onChange={(e) =>
                                  onUpdateRecordCell(
                                    originalIndex,
                                    header,
                                    e.target.value
                                  )
                                }
                                placeholder="—"
                                aria-label={`Row ${originalIndex + 1} ${header}`}
                                className={`w-full truncate rounded px-1 py-0.5 text-[11px] bg-transparent placeholder:text-[#737373] focus:bg-[#141414] focus:outline-none focus:ring-1 focus:ring-[#4F46E5] ${
                                  isIdCell ? "font-mono text-[#A5B4FC]" : ""
                                }`}
                              />
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          );
        })()}

        {totalPages > 1 && (
          <div className="flex items-center justify-between text-[11px] text-[#A3A3A3]">
            <span>
              Page {safePage + 1} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="rounded border border-[#262626] bg-[#1A1A1A] px-2 py-0.5 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="rounded border border-[#262626] bg-[#1A1A1A] px-2 py-0.5 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mapping Editor Modal */}
      <MappingEditorModal
        key={editingPlaceholderKey || "closed"}
        open={Boolean(editingPlaceholderKey)}
        placeholderKey={editingPlaceholderKey}
        initialConfig={
          editingPlaceholderKey ? columnMappings[editingPlaceholderKey] : null
        }
        headers={dataset.headers}
        sampleRecord={currentRecord}
        onSave={handleSaveSingleMapping}
        onClear={handleClearMapping}
        onClose={onCloseMappingEditor}
      />
    </div>
  );
}
