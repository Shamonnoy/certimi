"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileArchive,
  FileText,
  X,
} from "lucide-react";
import Button from "@/components/ui/Button";
import { CertificateElementContent } from "@/components/templates/CertificatePreview";
import { getUnresolvedPlaceholders } from "@/lib/mapping/participantPreview";
import { validateCertificateIds } from "@/lib/certificateIdGenerator";

export function PreviewModal({
  open,
  onClose,
  projectName,
  elements,
  canvasDimensions,
  canvasBackground = "#FFFFFF",
  dataset = null,
  columnMappings = {},
  selectedRecordIndex = 0,
  onSelectRecordIndex,
}) {
  const [mode, setMode] = useState("data"); // 'data' | 'placeholders'

  if (!open) return null;

  const dims = canvasDimensions || { width: 842, height: 595 };
  const isPortrait = dims.height > dims.width;
  const maxWidth = isPortrait ? 440 : 680;
  const scale = maxWidth / dims.width;

  const hasDataset = Boolean(dataset && dataset.rows && dataset.rows.length > 0);
  const activeRecord =
    mode === "data" && hasDataset
      ? dataset.rows[selectedRecordIndex] || dataset.rows[0]
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-xl border border-[#252D3A] bg-[#111827] shadow-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252D3A] bg-[#0D1117] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
            <h2
              id="preview-modal-title"
              className="text-sm font-semibold text-[#F9FAFB]"
            >
              Preview — {projectName}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hasDataset && mode === "data" && (
              <div className="flex items-center gap-1.5 rounded-lg border border-[#252D3A] bg-[#111827] px-2 py-1">
                <button
                  type="button"
                  disabled={selectedRecordIndex <= 0}
                  onClick={() =>
                    onSelectRecordIndex(Math.max(0, selectedRecordIndex - 1))
                  }
                  className="text-[#9CA3AF] hover:text-[#F9FAFB] disabled:opacity-35 cursor-pointer"
                  aria-label="Previous record"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] font-mono text-[#F9FAFB] px-1">
                  {selectedRecordIndex + 1} / {dataset.rows.length}
                </span>
                <button
                  type="button"
                  disabled={selectedRecordIndex >= dataset.rows.length - 1}
                  onClick={() =>
                    onSelectRecordIndex(
                      Math.min(dataset.rows.length - 1, selectedRecordIndex + 1)
                    )
                  }
                  className="text-[#9CA3AF] hover:text-[#F9FAFB] disabled:opacity-35 cursor-pointer"
                  aria-label="Next record"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="inline-flex rounded-lg border border-[#252D3A] bg-[#111827] p-0.5">
              <button
                type="button"
                onClick={() => setMode("data")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  mode === "data"
                    ? "bg-[#161B26] text-[#F9FAFB]"
                    : "text-[#9CA3AF] hover:text-[#F9FAFB]"
                }`}
              >
                {hasDataset ? "Participant Data" : "Sample Data"}
              </button>
              <button
                type="button"
                onClick={() => setMode("placeholders")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  mode === "placeholders"
                    ? "bg-[#161B26] text-[#F9FAFB]"
                    : "text-[#9CA3AF] hover:text-[#F9FAFB]"
                }`}
              >
                Placeholders
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-[#161B26] hover:text-[#F9FAFB] cursor-pointer"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Dark backdrop framing LIGHT ONLY white certificate */}
        <div className="flex-1 overflow-auto bg-[#090B10] p-6 flex items-center justify-center">
          <div
            className="relative text-[#111827] border border-[#252D3A] shadow-xl overflow-hidden shrink-0"
            style={{
              backgroundColor: canvasBackground || "#FFFFFF",
              width: `${Math.round(dims.width * scale)}px`,
              height: `${Math.round(dims.height * scale)}px`,
            }}
          >
            <div
              style={{
                width: `${dims.width}px`,
                height: `${dims.height}px`,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                position: "relative",
              }}
            >
              {elements
                .filter((el) => el.visible !== false)
                .map((el) => (
                  <div
                    key={el.id}
                    style={{
                      position: "absolute",
                      left: `${el.x}px`,
                      top: `${el.y}px`,
                      width: `${el.width}px`,
                      height: `${el.height}px`,
                      transform: el.rotation
                        ? `rotate(${el.rotation}deg)`
                        : undefined,
                    }}
                  >
                    <CertificateElementContent
                      element={el}
                      replacePlaceholders={mode === "data" && !hasDataset}
                      activeRecord={activeRecord}
                      columnMappings={columnMappings}
                      headers={dataset?.headers || []}
                    />
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExportModal({
  open,
  onClose,
  projectName,
  canvasDimensions,
  elements = [],
  dataset = null,
  columnMappings = {},
  onOpenMappingEditor,
}) {
  const recordCount = dataset?.rows?.length || 0;
  const [format, setFormat] = useState(recordCount > 0 ? "zip" : "pdf");

  if (!open) return null;

  const unresolved = dataset
    ? getUnresolvedPlaceholders(elements, columnMappings, dataset.headers)
    : [];
  const idValidation = dataset
    ? validateCertificateIds(dataset.rows, dataset.activeIdColumn)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#252D3A] bg-[#111827] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#252D3A] bg-[#0D1117] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Download className="h-4 w-4 text-[#60A5FA]" aria-hidden="true" />
            <h2
              id="export-modal-title"
              className="text-sm font-semibold text-[#F9FAFB]"
            >
              Export Certificates
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-[#161B26] hover:text-[#F9FAFB] cursor-pointer"
            aria-label="Close export dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-lg bg-[#161B26] border border-[#252D3A] p-3 text-xs text-[#9CA3AF] space-y-1">
            <p>
              <span className="font-medium text-[#F9FAFB]">Project:</span>{" "}
              {projectName}
            </p>
            <p>
              <span className="font-medium text-[#F9FAFB]">Canvas:</span>{" "}
              {canvasDimensions?.width ?? 842} × {canvasDimensions?.height ?? 595} px ·{" "}
              {elements.length} layers
            </p>
            <p>
              <span className="font-medium text-[#F9FAFB]">Participants:</span>{" "}
              {recordCount > 0 ? `${recordCount} imported records ready` : "Single template"}
            </p>
            {dataset?.activeIdColumn && (
              <p>
                <span className="font-medium text-[#F9FAFB]">Certificate IDs:</span>{" "}
                {idValidation?.duplicateCount > 0 || idValidation?.emptyCount > 0
                  ? `${idValidation.duplicateCount} duplicate(s), ${idValidation.emptyCount} empty`
                  : `${recordCount} unique IDs ready (${dataset.activeIdColumn})`}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#9CA3AF]">Export Mode</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFormat("pdf")}
                className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  format === "pdf"
                    ? "border-[#3B82F6] bg-[#3B82F6]/15"
                    : "border-[#252D3A] bg-[#161B26] hover:border-[#374151]"
                }`}
              >
                <FileText
                  className={`h-4 w-4 ${
                    format === "pdf" ? "text-[#60A5FA]" : "text-[#9CA3AF]"
                  }`}
                />
                <span className="text-xs font-semibold text-[#F9FAFB]">
                  Single PDF
                </span>
                <span className="text-[11px] text-[#9CA3AF]">
                  White certificate PDF
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFormat("zip")}
                className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  format === "zip"
                    ? "border-[#3B82F6] bg-[#3B82F6]/15"
                    : "border-[#252D3A] bg-[#161B26] hover:border-[#374151]"
                }`}
              >
                <FileArchive
                  className={`h-4 w-4 ${
                    format === "zip" ? "text-[#60A5FA]" : "text-[#9CA3AF]"
                  }`}
                />
                <span className="text-xs font-semibold text-[#F9FAFB]">
                  Bulk ZIP Archive
                </span>
                <span className="text-[11px] text-[#9CA3AF]">
                  {recordCount > 0 ? `${recordCount} certificates` : "Mapped batch export"}
                </span>
              </button>
            </div>
          </div>

          {unresolved.length > 0 && (
            <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 space-y-1.5">
              <p className="font-medium">
                {unresolved.length} unresolved placeholder(s) detected:
              </p>
              <div className="flex flex-wrap gap-1">
                {unresolved.map((u) => (
                  <button
                    key={u.key}
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onOpenMappingEditor) onOpenMappingEditor(u.key);
                    }}
                    className="rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-mono text-[11px] hover:bg-amber-500/25 cursor-pointer"
                  >
                    {`{{${u.key}}}`} ({u.reason})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-lg border border-[#3B82F6]/35 bg-[#3B82F6]/10 px-3.5 py-2.5 text-xs text-[#93C5FD] leading-relaxed">
            Your certificate template, uploaded media, and mapped participant
            records are ready. PDF rendering and ZIP packaging will connect in
            the export pipeline phase.
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
