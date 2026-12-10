"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Fingerprint,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import {
  DEFAULT_ID_CONFIG,
  previewCertificateIdSample,
} from "@/lib/certificateIdGenerator";

export default function CertificateIdPanel({
  config = DEFAULT_ID_CONFIG,
  activeIdColumn,
  detectedOriginalColumn,
  idValidation,
  selectedRowIndices = [],
  currentRecordIndex = 0,
  onChangeConfig,
  onRegenerateAll,
  onRegenerateSelected,
  onUseExistingColumn,
  onResetConfig,
}) {
  const [expanded, setExpanded] = useState(true);
  const [confirmMode, setConfirmMode] = useState(null); // null | 'all' | 'selected'

  const cfg = { ...DEFAULT_ID_CONFIG, ...(config || {}) };
  const sampleId = previewCertificateIdSample(cfg);

  const update = (patch) => {
    onChangeConfig({ ...cfg, ...patch });
  };

  const hasIssues =
    idValidation &&
    (idValidation.duplicateCount > 0 ||
      idValidation.emptyCount > 0 ||
      idValidation.invalidFormatCount > 0);

  return (
    <div className="rounded-lg border border-[#252D3A] bg-[#161B26] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left hover:bg-[#1E2534] transition-colors cursor-pointer"
        aria-expanded={expanded}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Fingerprint className="h-4 w-4 text-[#60A5FA] shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#F9FAFB]">
              Certificate ID Generator
            </p>
            <p className="truncate text-[10px] font-mono text-[#9CA3AF]">
              {cfg.method === "manual" && detectedOriginalColumn
                ? `Manual (${detectedOriginalColumn})`
                : `Preview: ${sampleId}`}
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-[#6B7280]" />
        )}
      </button>

      {expanded && (
        <div className="border-t border-[#252D3A] p-3 space-y-3">
          {/* Existing column detection notice */}
          {detectedOriginalColumn && (
            <div className="rounded-md border border-[#3B82F6]/30 bg-[#3B82F6]/10 p-2 text-[11px] text-[#93C5FD] flex items-center justify-between gap-2">
              <span className="truncate">
                Detected column:{" "}
                <strong className="font-mono text-[#F9FAFB]">
                  {detectedOriginalColumn}
                </strong>
              </span>
              {cfg.method !== "manual" && (
                <button
                  type="button"
                  onClick={onUseExistingColumn}
                  className="shrink-0 rounded border border-[#3B82F6]/40 bg-[#111827] px-2 py-0.5 text-[10px] font-medium text-[#60A5FA] hover:bg-[#161B26] cursor-pointer"
                >
                  Use Existing
                </button>
              )}
            </div>
          )}

          {/* Validation Alerts */}
          {hasIssues && (
            <div className="rounded-md border border-amber-500/35 bg-amber-500/10 p-2 text-[11px] text-amber-200 space-y-0.5">
              <div className="flex items-center gap-1.5 font-medium">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>ID Validation Issues</span>
              </div>
              {idValidation.duplicateCount > 0 && (
                <p>{idValidation.duplicateCount} record(s) have duplicate IDs.</p>
              )}
              {idValidation.emptyCount > 0 && (
                <p>{idValidation.emptyCount} record(s) have empty IDs.</p>
              )}
              {idValidation.invalidFormatCount > 0 && (
                <p>
                  {idValidation.invalidFormatCount} record(s) have invalid ID
                  format.
                </p>
              )}
            </div>
          )}

          {/* Method selector */}
          <div className="grid grid-cols-2 gap-2">
            <label className="block col-span-2">
              <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                Generation Method
              </span>
              <select
                value={cfg.method}
                onChange={(e) => {
                  const nextMethod = e.target.value;
                  if (nextMethod === "manual" && detectedOriginalColumn) {
                    onUseExistingColumn();
                  } else {
                    update({ method: nextMethod });
                  }
                }}
                className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="sequential">Sequential IDs</option>
                <option value="random">Random Unique IDs</option>
                <option value="uuid">UUID (v4)</option>
                <option value="manual" disabled={!detectedOriginalColumn}>
                  Manual (From Uploaded Column)
                </option>
              </select>
            </label>
          </div>

          {/* Customization Controls (Sequential / Random) */}
          {(cfg.method === "sequential" || cfg.method === "random") && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Prefix
                  </span>
                  <input
                    type="text"
                    value={cfg.prefix}
                    onChange={(e) => update({ prefix: e.target.value })}
                    placeholder="CERT"
                    className="h-7 w-full rounded border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Separator
                  </span>
                  <select
                    value={cfg.separator}
                    onChange={(e) => update({ separator: e.target.value })}
                    className="h-7 w-full rounded border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
                  >
                    <option value="-">Hyphen (-)</option>
                    <option value="_">Underscore (_)</option>
                    <option value="">None</option>
                    <option value="custom">Custom</option>
                  </select>
                </label>
              </div>

              {cfg.separator === "custom" && (
                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Custom Separator
                  </span>
                  <input
                    type="text"
                    value={cfg.customSeparator || ""}
                    onChange={(e) => update({ customSeparator: e.target.value })}
                    placeholder="e.g. /"
                    className="h-7 w-full rounded border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB]"
                  />
                </label>
              )}

              {cfg.method === "sequential" ? (
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                      Start Number
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={cfg.startNumber}
                      onChange={(e) =>
                        update({ startNumber: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="h-7 w-full rounded border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                      Digits (Padding)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={cfg.digits}
                      onChange={(e) =>
                        update({
                          digits: Math.max(1, Math.min(10, Number(e.target.value) || 3)),
                        })
                      }
                      className="h-7 w-full rounded border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] tabular-nums"
                    />
                  </label>
                </div>
              ) : (
                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Random Code Length
                  </span>
                  <input
                    type="number"
                    min={4}
                    max={12}
                    value={cfg.randomLength || 6}
                    onChange={(e) =>
                      update({
                        randomLength: Math.max(
                          4,
                          Math.min(12, Number(e.target.value) || 6)
                        ),
                      })
                    }
                    className="h-7 w-full rounded border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] tabular-nums"
                  />
                </label>
              )}

              <div className="grid grid-cols-2 gap-2 items-center">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#E5E7EB] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(cfg.includeYear)}
                    onChange={(e) => update({ includeYear: e.target.checked })}
                    className="accent-[#3B82F6]"
                  />
                  <span>Include Year</span>
                </label>

                {cfg.includeYear && (
                  <input
                    type="number"
                    value={cfg.year}
                    onChange={(e) =>
                      update({ year: Number(e.target.value) || 2026 })
                    }
                    aria-label="Certificate ID year"
                    className="h-7 w-full rounded border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] tabular-nums"
                  />
                )}
              </div>

              <label className="block">
                <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                  Custom Format (optional)
                </span>
                <input
                  type="text"
                  value={cfg.customFormat || ""}
                  onChange={(e) => update({ customFormat: e.target.value })}
                  placeholder="{PREFIX}-{YEAR}-{NUM}"
                  className="h-7 w-full rounded border border-[#252D3A] bg-[#0D1117] px-2 font-mono text-[11px] text-[#F9FAFB] placeholder:text-[#6B7280]"
                />
              </label>
            </div>
          )}

          {/* Sample preview & Target column */}
          {cfg.method !== "manual" && (
            <div className="rounded border border-[#252D3A] bg-[#0D1117] px-2.5 py-1.5 flex items-center justify-between text-[11px]">
              <span className="text-[#9CA3AF]">Next ID Format:</span>
              <span className="font-mono font-semibold text-[#60A5FA]">
                {sampleId}
              </span>
            </div>
          )}

          {/* Confirmation Warning or Action Buttons */}
          {confirmMode ? (
            <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-2.5 space-y-2 text-[11px] text-amber-200">
              <p>
                {confirmMode === "all"
                  ? `Regenerating all IDs will overwrite existing values in "${activeIdColumn || "Certificate ID"}".`
                  : `Regenerate IDs for ${
                      selectedRowIndices.length > 0
                        ? `${selectedRowIndices.length} selected participant(s)`
                        : `Record #${currentRecordIndex + 1}`
                    }?`}
              </p>
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmMode(null)}
                  className="h-6 rounded border border-[#252D3A] bg-[#111827] px-2 text-[10px] text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirmMode === "all") {
                      onRegenerateAll();
                    } else {
                      const targets =
                        selectedRowIndices.length > 0
                          ? selectedRowIndices
                          : [currentRecordIndex];
                      onRegenerateSelected(targets);
                    }
                    setConfirmMode(null);
                  }}
                  className="h-6 rounded bg-[#3B82F6] px-2.5 text-[10px] font-medium text-white hover:bg-[#2563EB] cursor-pointer"
                >
                  Confirm Regenerate
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {cfg.method !== "manual" && (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmMode("all")}
                    className="flex-1 inline-flex h-7 items-center justify-center gap-1 rounded border border-[#3B82F6]/40 bg-[#3B82F6]/15 px-2 text-[11px] font-medium text-[#93C5FD] hover:bg-[#3B82F6]/25 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Regenerate All</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode("selected")}
                    className="inline-flex h-7 items-center justify-center gap-1 rounded border border-[#252D3A] bg-[#111827] px-2 text-[11px] font-medium text-[#E5E7EB] hover:border-[#3B82F6] cursor-pointer"
                    title="Regenerate selected rows or current participant"
                  >
                    <span>
                      {selectedRowIndices.length > 0
                        ? `Regen (${selectedRowIndices.length})`
                        : "Regen Current"}
                    </span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onResetConfig}
                title="Reset generator configuration"
                aria-label="Reset ID generator settings"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#252D3A] bg-[#111827] text-[#9CA3AF] hover:text-[#F9FAFB] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
