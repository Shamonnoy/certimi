"use client";

import { useMemo, useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { CERTIFICATE_FIELDS } from "@/lib/mockData";
import {
  exportParsedDataAsCsv,
  extractPlaceholders,
  formatBytes,
  parseParticipantFile,
  parseSheetFromWorkbook,
  suggestColumnMappings,
  validateParticipantRecords,
} from "@/lib/participantData";

const PAGE_SIZE = 15;

export default function DataPanel({
  dataset,
  columnMappings = {},
  selectedRecordIndex = 0,
  elements = [],
  onDatasetLoaded,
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
  const [customFieldDraft, setCustomFieldDraft] = useState("");

  const templateTokens = useMemo(() => extractPlaceholders(elements), [elements]);

  const mappingOptions = useMemo(() => {
    const map = new Map();
    for (const f of CERTIFICATE_FIELDS) {
      map.set(f.key, f.label);
    }
    for (const token of templateTokens) {
      if (!map.has(token)) {
        map.set(token, `Custom ({{${token}}})`);
      }
    }
    for (const mapped of Object.values(columnMappings || {})) {
      if (mapped && !map.has(mapped)) {
        map.set(mapped, `Custom ({{${mapped}}})`);
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [templateTokens, columnMappings]);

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
      const cleanDataset = {
        fileName: parsed.fileName,
        fileSize: parsed.fileSize,
        fileType: parsed.fileType,
        sheets: parsed.sheets,
        activeSheet: parsed.activeSheet,
        headers: parsed.headers,
        rows: parsed.rows,
      };
      const suggested = suggestColumnMappings(parsed.headers, elements);
      setPage(0);
      setSearchQuery("");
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
      const nextDataset = {
        ...dataset,
        activeSheet: parsed.activeSheet,
        sheets: parsed.sheets,
        headers: parsed.headers,
        rows: parsed.rows,
      };
      const suggested = suggestColumnMappings(parsed.headers, elements);
      setPage(0);
      onDatasetLoaded(nextDataset, suggested);
    } catch (err) {
      setError(err.message || "Failed to switch worksheet.");
    }
  };

  const handleMappingChange = (header, targetField) => {
    const next = { ...columnMappings };
    // Prevent duplicate mappings to the same certificate field
    if (targetField) {
      for (const [col, mapped] of Object.entries(next)) {
        if (col !== header && mapped === targetField) {
          delete next[col];
        }
      }
      next[header] = targetField;
    } else {
      delete next[header];
    }
    onChangeMappings(next);
  };

  const handleAddCustomMapping = (header) => {
    const clean = customFieldDraft
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, "_");
    if (!clean) return;
    handleMappingChange(header, clean);
    setCustomFieldDraft("");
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
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Participant Data
          </h2>
          <p className="mt-1 text-[11px] text-[#6B7280] leading-relaxed">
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
              ? "border-[#3B82F6] bg-[#3B82F6]/10"
              : "border-[#252D3A] bg-[#161B26]"
          }`}
        >
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#111827] border border-[#252D3A] text-[#60A5FA]">
            <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="text-xs font-medium text-[#F9FAFB]">
            {loading ? "Parsing spreadsheet..." : "Drop CSV or Excel file here"}
          </p>
          <p className="mt-1 text-[11px] text-[#9CA3AF]">
            Supports .csv, .xlsx, .xls up to 15 MB
          </p>

          <button
            type="button"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#3B82F6] px-3.5 text-xs font-medium text-white hover:bg-[#2563EB] disabled:opacity-50 cursor-pointer"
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

        <div className="rounded-lg border border-[#252D3A] bg-[#161B26] p-3 text-[11px] text-[#9CA3AF] space-y-1">
          <p className="font-medium text-[#F9FAFB]">Browser-only privacy</p>
          <p>
            Files are parsed directly in your browser using PapaParse and
            SheetJS. Participant records are never uploaded to any server.
          </p>
        </div>
      </div>
    );
  }

  const totalRecords = dataset.rows.length;
  const safeRecordIdx = Math.max(0, Math.min(selectedRecordIndex, totalRecords - 1));

  return (
    <div className="space-y-4">
      {filePicker}

      {/* Uploaded File Summary */}
      <div className="rounded-lg border border-[#252D3A] bg-[#161B26] p-3 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#60A5FA]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#F9FAFB]">
                {dataset.fileName}
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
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
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#252D3A] bg-[#111827] text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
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
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#252D3A] bg-[#111827] text-[#9CA3AF] hover:text-[#F87171] cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Excel Worksheet Selector */}
        {dataset.sheets && dataset.sheets.length > 1 && (
          <label className="block pt-1 border-t border-[#252D3A]">
            <span className="block text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF] mb-1">
              Worksheet
            </span>
            <select
              value={dataset.activeSheet || dataset.sheets[0]}
              onChange={(e) => handleSheetChange(e.target.value)}
              disabled={!hasWorkbookBuffer}
              className="h-7 w-full rounded border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none disabled:opacity-50"
            >
              {dataset.sheets.map((sheet) => (
                <option key={sheet} value={sheet}>
                  {sheet}
                </option>
              ))}
            </select>
          </label>
        )}

        {error && (
          <p className="text-[11px] text-[#FCA5A5]">{error}</p>
        )}
      </div>

      {/* Live Participant Navigator */}
      {totalRecords > 0 && (
        <div className="rounded-lg border border-[#3B82F6]/35 bg-[#3B82F6]/10 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#F9FAFB]">
              Live Certificate Preview
            </span>
            <span className="text-[11px] font-mono text-[#93C5FD]">
              Record {safeRecordIdx + 1} of {totalRecords}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectRecordIndex(Math.max(0, safeRecordIdx - 1))}
              disabled={safeRecordIdx <= 0}
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#252D3A] bg-[#111827] text-[#F9FAFB] disabled:opacity-40 cursor-pointer"
              aria-label="Previous participant"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <select
              value={safeRecordIdx}
              onChange={(e) => onSelectRecordIndex(Number(e.target.value))}
              aria-label="Select participant record"
              className="h-7 flex-1 min-w-0 rounded border border-[#252D3A] bg-[#111827] px-2 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
            >
              {dataset.rows.slice(0, 200).map((row, idx) => {
                const primaryCol =
                  Object.entries(columnMappings).find(
                    ([, field]) => field === "full_name"
                  )?.[0] || dataset.headers[0];
                const label = row[primaryCol] || `Record ${idx + 1}`;
                return (
                  <option key={idx} value={idx}>
                    #{idx + 1} — {label}
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={() =>
                onSelectRecordIndex(Math.min(totalRecords - 1, safeRecordIdx + 1))
              }
              disabled={safeRecordIdx >= totalRecords - 1}
              className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#252D3A] bg-[#111827] text-[#F9FAFB] disabled:opacity-40 cursor-pointer"
              aria-label="Next participant"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Validation Status */}
      {validation &&
        (validation.unmappedTokens.length > 0 ||
          validation.missingCellCount > 0) && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200 space-y-1">
            {validation.unmappedTokens.length > 0 && (
              <p>
                Unmapped certificate placeholders:{" "}
                <span className="font-mono">
                  {validation.unmappedTokens.map((t) => `{{${t}}}`).join(", ")}
                </span>
              </p>
            )}
            {validation.missingCellCount > 0 && (
              <p>
                {validation.invalidRowCount} record(s) have{" "}
                {validation.missingCellCount} missing mapped value(s).
              </p>
            )}
          </div>
        )}

      {/* Column Mapping Section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Column Mapping
          </h3>
          <span className="text-[11px] text-[#6B7280]">
            {Object.keys(columnMappings).length}/{dataset.headers.length} mapped
          </span>
        </div>

        <div className="space-y-1.5">
          {dataset.headers.map((header) => {
            const currentField = columnMappings[header] || "";
            return (
              <div
                key={header}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#252D3A] bg-[#161B26] px-2.5 py-1.5"
              >
                <span
                  className="min-w-0 flex-1 truncate font-mono text-[11px] text-[#F9FAFB]"
                  title={header}
                >
                  {header}
                </span>
                <select
                  value={currentField}
                  onChange={(e) => {
                    if (e.target.value === "__custom__") {
                      const customKey = window.prompt(
                        "Enter custom placeholder key (e.g. score, mentor):"
                      );
                      if (customKey) {
                        const clean = customKey
                          .trim()
                          .toLowerCase()
                          .replace(/[^a-z0-9_.-]/g, "_");
                        if (clean) handleMappingChange(header, clean);
                      }
                      return;
                    }
                    handleMappingChange(header, e.target.value);
                  }}
                  aria-label={`Map column ${header}`}
                  className={`h-7 w-36 shrink-0 rounded border px-1.5 text-[11px] focus:border-[#3B82F6] focus:outline-none ${
                    currentField
                      ? "border-[#3B82F6]/50 bg-[#0D1117] text-[#60A5FA]"
                      : "border-[#252D3A] bg-[#0D1117] text-[#9CA3AF]"
                  }`}
                >
                  <option value="">Unmapped</option>
                  {mappingOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                  <option value="__custom__">+ Custom field...</option>
                </select>
              </div>
            );
          })}
        </div>

        {/* Quick custom field input */}
        <div className="flex items-center gap-1.5 pt-1">
          <input
            type="text"
            value={customFieldDraft}
            onChange={(e) => setCustomFieldDraft(e.target.value)}
            placeholder="Custom field key..."
            className="h-7 flex-1 rounded border border-[#252D3A] bg-[#0D1117] px-2 text-[11px] text-[#F9FAFB] placeholder:text-[#6B7280] focus:border-[#3B82F6] focus:outline-none"
          />
          <button
            type="button"
            disabled={!customFieldDraft.trim()}
            onClick={() => {
              const firstUnmapped = dataset.headers.find(
                (h) => !columnMappings[h]
              );
              if (firstUnmapped) handleAddCustomMapping(firstUnmapped);
            }}
            className="h-7 rounded border border-[#252D3A] bg-[#161B26] px-2 text-[11px] text-[#9CA3AF] hover:text-[#F9FAFB] disabled:opacity-40 cursor-pointer"
          >
            Map next
          </button>
        </div>
      </div>

      {/* Data Preview Table */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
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
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#60A5FA] hover:underline cursor-pointer"
          >
            <Download className="h-3 w-3" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Search participants..."
            aria-label="Search participant records"
            className="h-7 w-full rounded-md border border-[#252D3A] bg-[#0D1117] pl-8 pr-2.5 text-xs text-[#F9FAFB] placeholder:text-[#6B7280] focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#252D3A] bg-[#0D1117]">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="border-b border-[#252D3A] bg-[#161B26] text-[#9CA3AF]">
                <th className="px-2 py-1.5 font-medium w-8">#</th>
                {dataset.headers.slice(0, 4).map((h) => (
                  <th key={h} className="px-2 py-1.5 font-medium truncate max-w-[90px]">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252D3A]">
              {pageRows.map(({ row, originalIndex }) => {
                const isSelected = originalIndex === safeRecordIdx;
                const isInvalid = validation?.invalidRowIndices.has(originalIndex);
                return (
                  <tr
                    key={originalIndex}
                    onClick={() => onSelectRecordIndex(originalIndex)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#3B82F6]/15 text-[#F9FAFB]"
                        : "text-[#E5E7EB] hover:bg-[#161B26]"
                    }`}
                  >
                    <td className="px-2 py-1.5 font-mono text-[10px] text-[#6B7280]">
                      {originalIndex + 1}
                      {isInvalid && (
                        <span
                          className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400"
                          title="Missing mapped value"
                        />
                      )}
                    </td>
                    {dataset.headers.slice(0, 4).map((header) => {
                      const val = row[header] ?? "";
                      const isMissing = val === "" && Boolean(columnMappings[header]);
                      return (
                        <td key={header} className="px-1.5 py-1 max-w-[100px]">
                          <input
                            type="text"
                            value={val}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectRecordIndex(originalIndex);
                            }}
                            onChange={(e) =>
                              onUpdateRecordCell(originalIndex, header, e.target.value)
                            }
                            placeholder={isMissing ? "Missing" : "—"}
                            aria-label={`Row ${originalIndex + 1} ${header}`}
                            className={`w-full truncate rounded px-1 py-0.5 text-[11px] bg-transparent focus:bg-[#111827] focus:outline-none focus:ring-1 focus:ring-[#3B82F6] ${
                              isMissing
                                ? "placeholder:text-amber-400/80 ring-1 ring-amber-500/40"
                                : "placeholder:text-[#6B7280]"
                            }`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between text-[11px] text-[#9CA3AF]">
            <span>
              Page {safePage + 1} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="rounded border border-[#252D3A] bg-[#161B26] px-2 py-0.5 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="rounded border border-[#252D3A] bg-[#161B26] px-2 py-0.5 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
