"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileImage,
  FileText,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { CertificateElementContent } from "@/components/templates/CertificatePreview";
import { getUnresolvedPlaceholders } from "@/lib/mapping/participantPreview";
import { validateCertificateIds } from "@/lib/certificateIdGenerator";
import {
  buildCertificateFilename,
  createZipArchive,
  dataUrlToBlob,
  pngDataUrlToPdfBlob,
  renderElementToPngDataUrl,
  sanitizeFilenamePart,
  triggerBlobDownload,
  waitForNextPaint,
} from "@/lib/exportCertificates";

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
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[90vh] w-[95vw] max-w-4xl sm:max-w-4xl flex-col gap-0 overflow-hidden border-[#262626] bg-[#141414] p-0 shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262626] bg-[#111111] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
            <DialogTitle className="text-sm font-semibold text-[#FAFAFA]">
              Preview — {projectName}
            </DialogTitle>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hasDataset && mode === "data" && (
              <div className="flex items-center gap-1.5 rounded-lg border border-[#262626] bg-[#141414] px-2 py-1">
                <button
                  type="button"
                  disabled={selectedRecordIndex <= 0}
                  onClick={() =>
                    onSelectRecordIndex(Math.max(0, selectedRecordIndex - 1))
                  }
                  className="text-[#A3A3A3] hover:text-[#FAFAFA] disabled:opacity-35 cursor-pointer"
                  aria-label="Previous record"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] font-mono text-[#FAFAFA] px-1 tabular-nums">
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
                  className="text-[#A3A3A3] hover:text-[#FAFAFA] disabled:opacity-35 cursor-pointer"
                  aria-label="Next record"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="inline-flex rounded-lg border border-[#262626] bg-[#141414] p-0.5">
              <button
                type="button"
                onClick={() => setMode("data")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  mode === "data"
                    ? "bg-[#1A1A1A] text-[#FAFAFA]"
                    : "text-[#A3A3A3] hover:text-[#FAFAFA]"
                }`}
              >
                {hasDataset ? "Participant Data" : "Sample Data"}
              </button>
              <button
                type="button"
                onClick={() => setMode("placeholders")}
                className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  mode === "placeholders"
                    ? "bg-[#1A1A1A] text-[#FAFAFA]"
                    : "text-[#A3A3A3] hover:text-[#FAFAFA]"
                }`}
              >
                Placeholders
              </button>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              className="text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA]"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Dark backdrop framing LIGHT ONLY white certificate */}
        <div className="flex-1 overflow-auto bg-[#0A0A0A] p-6 flex items-center justify-center">
          <div
            className="relative text-[#111827] border border-[#262626] shadow-xl overflow-hidden shrink-0"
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
      </DialogContent>
    </Dialog>
  );
}

export function ExportModal({
  open,
  onClose,
  projectName,
  canvasDimensions,
  canvasBackground = "#FFFFFF",
  elements = [],
  dataset = null,
  columnMappings = {},
  selectedRecordIndex = 0,
  selectedRowIndices = [],
  onOpenMappingEditor,
}) {
  const recordCount = dataset?.rows?.length || 0;
  const validSelectedIndices = Array.from(
    new Set(
      (selectedRowIndices || []).filter(
        (i) => Number.isInteger(i) && i >= 0 && i < recordCount
      )
    )
  );
  const selectedCount = validSelectedIndices.length;

  const [format, setFormat] = useState("pdf"); // 'pdf' | 'png'
  const [scope, setScope] = useState(recordCount > 0 ? "all" : "current"); // 'current' | 'selected' | 'all'
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });
  const [statusMessage, setStatusMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [renderRecord, setRenderRecord] = useState(null);

  const exportArtboardRef = useRef(null);
  const cancelRef = useRef(false);

  if (!open) return null;

  const dims = canvasDimensions || { width: 842, height: 595 };
  const unresolved = dataset
    ? getUnresolvedPlaceholders(elements, columnMappings, dataset.headers)
    : [];
  const idValidation = dataset
    ? validateCertificateIds(dataset.rows, dataset.activeIdColumn)
    : null;
  const hasIdIssues = Boolean(
    idValidation &&
      (idValidation.duplicateCount > 0 ||
        idValidation.emptyCount > 0 ||
        idValidation.invalidFormatCount > 0)
  );

  const safeCurrentIndex =
    recordCount > 0
      ? Math.max(0, Math.min(selectedRecordIndex, recordCount - 1))
      : 0;
  const currentRecord =
    recordCount > 0 ? dataset.rows[safeCurrentIndex] : null;

  const effectiveScope =
    recordCount === 0
      ? "current"
      : scope === "selected" && selectedCount === 0
        ? "current"
        : scope;

  const targetIndices =
    effectiveScope === "all"
      ? dataset.rows.map((_, idx) => idx)
      : effectiveScope === "selected"
        ? validSelectedIndices
        : [safeCurrentIndex];

  const handleStartExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setErrorMessage(null);
    setStatusMessage(null);
    cancelRef.current = false;

    const total = targetIndices.length;
    setProgress({ completed: 0, total });

    try {
      const usedNames = new Set();

      // Single certificate export (no dataset OR current participant)
      if (effectiveScope === "current" || recordCount === 0) {
        const record = recordCount > 0 ? currentRecord : null;
        setRenderRecord(record);
        await waitForNextPaint();

        const pngDataUrl = await renderElementToPngDataUrl(
          exportArtboardRef.current,
          {
            width: dims.width,
            height: dims.height,
            backgroundColor: canvasBackground || "#FFFFFF",
          }
        );

        const filename = record
          ? buildCertificateFilename({
              record,
              index: safeCurrentIndex,
              columnMappings,
              headers: dataset?.headers || [],
              activeIdColumn: dataset?.activeIdColumn,
              extension: format,
              usedNames,
            })
          : `${sanitizeFilenamePart(projectName) || "certificate"}.${format}`;

        const blob =
          format === "pdf"
            ? pngDataUrlToPdfBlob(pngDataUrl, dims.width, dims.height)
            : dataUrlToBlob(pngDataUrl);

        triggerBlobDownload(blob, filename);
        setProgress({ completed: 1, total: 1 });
        setStatusMessage(`Exported ${filename} successfully.`);
        return;
      }

      // Bulk export -> ZIP archive
      const zip = createZipArchive();
      let exportedCount = 0;
      for (let i = 0; i < targetIndices.length; i += 1) {
        if (cancelRef.current) {
          setStatusMessage(
            `Export cancelled after ${exportedCount} of ${total} certificate(s).`
          );
          return;
        }

        const rowIndex = targetIndices[i];
        const record = dataset.rows[rowIndex];
        setRenderRecord(record);
        await waitForNextPaint();

        if (cancelRef.current) {
          setStatusMessage(
            `Export cancelled after ${exportedCount} of ${total} certificate(s).`
          );
          return;
        }

        const pngDataUrl = await renderElementToPngDataUrl(
          exportArtboardRef.current,
          {
            width: dims.width,
            height: dims.height,
            backgroundColor: canvasBackground || "#FFFFFF",
          }
        );

        if (cancelRef.current) {
          setStatusMessage(
            `Export cancelled after ${exportedCount} of ${total} certificate(s).`
          );
          return;
        }

        const filename = buildCertificateFilename({
          record,
          index: rowIndex,
          columnMappings,
          headers: dataset.headers,
          activeIdColumn: dataset.activeIdColumn,
          extension: format,
          usedNames,
        });

        const blob =
          format === "pdf"
            ? pngDataUrlToPdfBlob(pngDataUrl, dims.width, dims.height)
            : dataUrlToBlob(pngDataUrl);

        zip.file(filename, blob);
        exportedCount += 1;
        setProgress({ completed: exportedCount, total });

        // Yield to keep browser UI responsive on large datasets
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }

      if (cancelRef.current) {
        setStatusMessage(
          `Export cancelled after ${exportedCount} of ${total} certificate(s).`
        );
        return;
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const zipName = `${sanitizeFilenamePart(projectName) || "certificates"}-${format}.zip`;
      triggerBlobDownload(zipBlob, zipName);
      setStatusMessage(
        `Exported ${exportedCount} ${format.toUpperCase()} certificate(s) to ${zipName}.`
      );
    } catch (err) {
      setErrorMessage(err?.message || "Failed to export certificates.");
    } finally {
      setIsExporting(false);
    }
  };

  const remaining = Math.max(0, progress.total - progress.completed);
  const percent =
    progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  return (
    <>
      {/* Hidden offscreen export surface using exact CertificateElementContent */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          left: "-99999px",
          top: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <div
          ref={exportArtboardRef}
          style={{
            position: "relative",
            width: `${dims.width}px`,
            height: `${dims.height}px`,
            backgroundColor: canvasBackground || "#FFFFFF",
            color: "#111827",
            overflow: "hidden",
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
                  transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                }}
              >
                <CertificateElementContent
                  element={el}
                  replacePlaceholders={false}
                  hideValidationBadges={true}
                  activeRecord={renderRecord}
                  columnMappings={columnMappings}
                  headers={dataset?.headers || []}
                />
              </div>
            ))}
        </div>
      </div>

      <Dialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isExporting) onClose();
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="w-[95vw] max-h-[90vh] overflow-y-auto max-w-md sm:max-w-md gap-0 border-[#262626] bg-[#141414] p-0 shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-[#262626] bg-[#111111] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Download className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
              <DialogTitle className="text-sm font-semibold text-[#FAFAFA]">
                Export Certificates
              </DialogTitle>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={isExporting}
              onClick={onClose}
              className="text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA]"
              aria-label="Close export dialog"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

        <div className="p-5 space-y-4">
          <div className="rounded-lg bg-[#1A1A1A] border border-[#262626] p-3 text-xs text-[#A3A3A3] space-y-1">
            <p>
              <span className="font-medium text-[#FAFAFA]">Project:</span>{" "}
              {projectName}
            </p>
            <p className="tabular-nums">
              <span className="font-medium text-[#FAFAFA]">Canvas:</span>{" "}
              {dims.width} × {dims.height} px ({dims.width >= dims.height ? "Landscape" : "Portrait"}) ·{" "}
              {elements.length} layers
            </p>
            <p>
              <span className="font-medium text-[#FAFAFA]">Participants:</span>{" "}
              {recordCount > 0 ? `${recordCount} imported records ready` : "Single template"}
            </p>
            {dataset?.activeIdColumn && (
              <p>
                <span className="font-medium text-[#FAFAFA]">Certificate IDs:</span>{" "}
                {hasIdIssues
                  ? [
                      idValidation.duplicateCount > 0
                        ? `${idValidation.duplicateCount} duplicate(s)`
                        : null,
                      idValidation.emptyCount > 0
                        ? `${idValidation.emptyCount} empty`
                        : null,
                      idValidation.invalidFormatCount > 0
                        ? `${idValidation.invalidFormatCount} invalid format`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(", ")
                  : `${recordCount} unique IDs ready (${dataset.activeIdColumn})`}
              </p>
            )}
          </div>

          {/* Export Format */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#A3A3A3]">Export Format</p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => setFormat("pdf")}
                className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                  format === "pdf"
                    ? "border-[#4F46E5] bg-[#4F46E5]/15"
                    : "border-[#262626] bg-[#1A1A1A] hover:border-[#3F3F46]"
                }`}
              >
                <FileText
                  className={`h-4 w-4 ${
                    format === "pdf" ? "text-[#818CF8]" : "text-[#A3A3A3]"
                  }`}
                />
                <span className="text-xs font-semibold text-[#FAFAFA]">
                  PDF Document
                </span>
                <span className="text-[11px] text-[#A3A3A3]">
                  Print-ready PDF
                </span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={() => setFormat("png")}
                className={`flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                  format === "png"
                    ? "border-[#4F46E5] bg-[#4F46E5]/15"
                    : "border-[#262626] bg-[#1A1A1A] hover:border-[#3F3F46]"
                }`}
              >
                <FileImage
                  className={`h-4 w-4 ${
                    format === "png" ? "text-[#818CF8]" : "text-[#A3A3A3]"
                  }`}
                />
                <span className="text-xs font-semibold text-[#FAFAFA]">
                  PNG Image
                </span>
                <span className="text-[11px] text-[#A3A3A3]">
                  High-DPI 2× raster
                </span>
              </button>
            </div>
          </div>

          {/* Export Scope */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#A3A3A3]">Export Scope</p>
            <div className="space-y-1.5">
              <label
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer ${
                  effectiveScope === "current"
                    ? "border-[#4F46E5] bg-[#4F46E5]/10 text-[#FAFAFA]"
                    : "border-[#262626] bg-[#1A1A1A] text-[#A3A3A3]"
                }`}
              >
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="export-scope"
                    checked={effectiveScope === "current"}
                    disabled={isExporting}
                    onChange={() => setScope("current")}
                    className="accent-[#4F46E5]"
                  />
                  <span>
                    {recordCount > 0
                      ? `Current Participant (#${safeCurrentIndex + 1})`
                      : "Current Certificate"}
                  </span>
                </span>
                <span className="text-[11px] font-mono text-[#737373]">
                  1 {format.toUpperCase()}
                </span>
              </label>

              {recordCount > 0 && (
                <>
                  <label
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                      selectedCount === 0
                        ? "opacity-45 cursor-not-allowed border-[#262626] bg-[#1A1A1A] text-[#737373]"
                        : effectiveScope === "selected"
                          ? "border-[#4F46E5] bg-[#4F46E5]/10 text-[#FAFAFA] cursor-pointer"
                          : "border-[#262626] bg-[#1A1A1A] text-[#A3A3A3] cursor-pointer"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="export-scope"
                        checked={effectiveScope === "selected"}
                        disabled={isExporting || selectedCount === 0}
                        onChange={() => setScope("selected")}
                        className="accent-[#4F46E5]"
                      />
                      <span>Selected Participants ({selectedCount})</span>
                    </span>
                    <span className="text-[11px] font-mono text-[#737373]">
                      ZIP
                    </span>
                  </label>

                  <label
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs cursor-pointer ${
                      effectiveScope === "all"
                        ? "border-[#4F46E5] bg-[#4F46E5]/10 text-[#FAFAFA]"
                        : "border-[#262626] bg-[#1A1A1A] text-[#A3A3A3]"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="export-scope"
                        checked={effectiveScope === "all"}
                        disabled={isExporting}
                        onChange={() => setScope("all")}
                        className="accent-[#4F46E5]"
                      />
                      <span>All Participants ({recordCount})</span>
                    </span>
                    <span className="text-[11px] font-mono text-[#737373]">
                      ZIP
                    </span>
                  </label>
                </>
              )}
            </div>
          </div>

          {hasIdIssues && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-medium">Certificate ID issues detected:</p>
                <p className="text-[11px] text-amber-200/90">
                  {[
                    idValidation.duplicateCount > 0
                      ? `${idValidation.duplicateCount} duplicate ID(s)`
                      : null,
                    idValidation.emptyCount > 0
                      ? `${idValidation.emptyCount} empty ID(s)`
                      : null,
                    idValidation.invalidFormatCount > 0
                      ? `${idValidation.invalidFormatCount} invalid-format ID(s)`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}{" "}
                  in {dataset?.activeIdColumn || "Certificate ID"}. You can fix or regenerate IDs in the Data panel before exporting.
                </p>
              </div>
            </div>
          )}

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
                    disabled={isExporting}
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

          {/* Progress Bar */}
          {(isExporting || progress.total > 1) && progress.total > 0 && (
            <div className="rounded-lg border border-[#262626] bg-[#1A1A1A] p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#FAFAFA]">
                  {isExporting ? "Generating certificates..." : "Export progress"}
                </span>
                <span className="font-mono text-[11px] text-[#A5B4FC] tabular-nums">
                  {progress.completed} / {progress.total} ({percent}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#111111]">
                <div
                  className="h-full bg-[#4F46E5] transition-all"
                  style={{ width: `${percent}%` }}
                />
              </div>
              {isExporting && (
                <p className="text-[11px] text-[#A3A3A3]">
                  Remaining: {remaining} certificate(s)
                </p>
              )}
            </div>
          )}

          {statusMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{statusMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            {isExporting ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  cancelRef.current = true;
                }}
              >
                Cancel Export
              </Button>
            ) : (
              <>
                <Button variant="secondary" size="sm" onClick={onClose}>
                  Close
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleStartExport}
                >
                  {isExporting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {effectiveScope === "current"
                      ? `Download ${format.toUpperCase()}`
                      : `Export ZIP (${targetIndices.length})`}
                  </span>
                </Button>
              </>
            )}
          </div>
        </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
