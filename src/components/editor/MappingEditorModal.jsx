"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import Button from "@/components/ui/Button";
import {
  createEmptyMapping,
  evaluateMapping,
  validateMappingConfig,
} from "@/lib/mapping/mappingEngine";

const MAPPING_TYPES = [
  { id: "single", label: "Single Column" },
  { id: "composite", label: "Combine Columns" },
  { id: "fixed", label: "Fixed Text" },
  { id: "expression", label: "Safe Operation" },
  { id: "unmapped", label: "Unmapped" },
];

const SEPARATORS = [
  { id: "space", label: 'Space (" ")' },
  { id: "comma", label: 'Comma (", ")' },
  { id: "hyphen", label: 'Hyphen (" - ")' },
  { id: "none", label: "No separator" },
  { id: "custom", label: "Custom" },
];

const EXPRESSION_OPS = [
  { id: "concat", label: "Concatenate non-empty values" },
  { id: "coalesce", label: "First non-empty column (fallback chain)" },
  { id: "initials", label: "Initials (e.g. A. P.)" },
  { id: "first_word", label: "First word only" },
];

export default function MappingEditorModal({
  open,
  placeholderKey,
  initialConfig,
  headers = [],
  sampleRecord = null,
  onSave,
  onClear,
  onClose,
}) {
  const [draft, setDraft] = useState(() =>
    createEmptyMapping(initialConfig || {})
  );

  if (!open || !placeholderKey) return null;

  const updateDraft = (patch) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const updateFormatting = (patch) => {
    setDraft((prev) => ({
      ...prev,
      formatting: { ...prev.formatting, ...patch },
    }));
  };

  const addSourceColumn = (col) => {
    if (!col) return;
    setDraft((prev) => ({
      ...prev,
      sourceColumns: [...(prev.sourceColumns || []), col],
    }));
  };

  const removeSourceColumn = (idx) => {
    setDraft((prev) => ({
      ...prev,
      sourceColumns: (prev.sourceColumns || []).filter((_, i) => i !== idx),
    }));
  };

  const moveSourceColumn = (idx, dir) => {
    const target = idx + dir;
    const cols = [...(draft.sourceColumns || [])];
    if (target < 0 || target >= cols.length) return;
    const [moved] = cols.splice(idx, 1);
    cols.splice(target, 0, moved);
    updateDraft({ sourceColumns: cols });
  };

  const previewEval = evaluateMapping(draft, sampleRecord, headers);

  const handleApply = () => {
    const status = validateMappingConfig(
      { ...draft, userDefined: true },
      headers
    );
    onSave(placeholderKey, {
      ...draft,
      status: draft.type === "unmapped" ? "unmapped" : status,
      userDefined: draft.type !== "unmapped",
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mapping-editor-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-xl border border-[#252D3A] bg-[#111827] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#252D3A] bg-[#0D1117] px-5 py-3.5">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal
              className="h-4 w-4 text-[#60A5FA] shrink-0"
              aria-hidden="true"
            />
            <h2
              id="mapping-editor-title"
              className="truncate text-sm font-semibold text-[#F9FAFB]"
            >
              Configure Mapping:{" "}
              <span className="font-mono text-[#60A5FA]">
                {`{{${placeholderKey}}}`}
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-[#161B26] hover:text-[#F9FAFB] cursor-pointer"
            aria-label="Close mapping editor"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 panel-scroll">
          {/* Mapping Type */}
          <div>
            <label
              htmlFor="mapping-type-select"
              className="block text-xs font-medium text-[#9CA3AF] mb-1.5"
            >
              Mapping Type
            </label>
            <select
              id="mapping-type-select"
              value={draft.type}
              onChange={(e) => {
                const nextType = e.target.value;
                let nextCols = draft.sourceColumns || [];
                if (nextType === "single" && nextCols.length === 0 && headers[0]) {
                  nextCols = [headers[0]];
                }
                if (nextType === "single" && nextCols.length > 1) {
                  nextCols = [nextCols[0]];
                }
                updateDraft({ type: nextType, sourceColumns: nextCols });
              }}
              className="h-9 w-full rounded-lg border border-[#252D3A] bg-[#0D1117] px-3 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
            >
              {MAPPING_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          {/* Single Column */}
          {draft.type === "single" && (
            <div>
              <label
                htmlFor="single-col-select"
                className="block text-xs font-medium text-[#9CA3AF] mb-1.5"
              >
                Source Column
              </label>
              <select
                id="single-col-select"
                value={draft.sourceColumns?.[0] || ""}
                onChange={(e) =>
                  updateDraft({
                    sourceColumns: e.target.value ? [e.target.value] : [],
                  })
                }
                className="h-9 w-full rounded-lg border border-[#252D3A] bg-[#0D1117] px-3 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="">Select column...</option>
                {headers.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Composite / Expression Source Columns */}
          {(draft.type === "composite" || draft.type === "expression") && (
            <div className="space-y-2.5 rounded-lg border border-[#252D3A] bg-[#161B26] p-3">
              {draft.type === "expression" && (
                <div>
                  <label className="block text-[11px] font-medium text-[#9CA3AF] mb-1">
                    Operation
                  </label>
                  <select
                    value={draft.expressionOp || "concat"}
                    onChange={(e) =>
                      updateDraft({ expressionOp: e.target.value })
                    }
                    className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
                  >
                    {EXPRESSION_OPS.map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#F9FAFB]">
                  Source Columns (in order)
                </span>
                <span className="text-[11px] text-[#9CA3AF]">
                  {(draft.sourceColumns || []).length} selected
                </span>
              </div>

              {(draft.sourceColumns || []).length === 0 ? (
                <p className="text-[11px] text-[#6B7280] py-2">
                  No columns added yet. Pick columns below to combine.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {(draft.sourceColumns || []).map((col, idx) => (
                    <li
                      key={`${col}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-md border border-[#252D3A] bg-[#0D1117] px-2.5 py-1.5"
                    >
                      <span className="truncate font-mono text-xs text-[#F9FAFB]">
                        {idx + 1}. {col}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSourceColumn(idx, -1)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded text-[#9CA3AF] hover:bg-[#161B26] hover:text-[#F9FAFB] disabled:opacity-30 cursor-pointer"
                          aria-label={`Move ${col} up`}
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.sourceColumns.length - 1}
                          onClick={() => moveSourceColumn(idx, 1)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded text-[#9CA3AF] hover:bg-[#161B26] hover:text-[#F9FAFB] disabled:opacity-30 cursor-pointer"
                          aria-label={`Move ${col} down`}
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSourceColumn(idx)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded text-[#9CA3AF] hover:bg-[#EF4444]/15 hover:text-[#F87171] cursor-pointer"
                          aria-label={`Remove ${col}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-center gap-2 pt-1">
                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      addSourceColumn(e.target.value);
                      e.target.value = "";
                    }
                  }}
                  aria-label="Add source column"
                  className="h-8 flex-1 rounded-md border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
                >
                  <option value="">+ Add column to combine...</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#252D3A] bg-[#111827] text-[#60A5FA]">
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="block">
                  <span className="block text-[11px] font-medium text-[#9CA3AF] mb-1">
                    Separator
                  </span>
                  <select
                    value={draft.separator || "space"}
                    onChange={(e) => updateDraft({ separator: e.target.value })}
                    className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
                  >
                    {SEPARATORS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>

                {draft.separator === "custom" && (
                  <label className="block">
                    <span className="block text-[11px] font-medium text-[#9CA3AF] mb-1">
                      Custom Separator
                    </span>
                    <input
                      type="text"
                      value={draft.customSeparator || ""}
                      onChange={(e) =>
                        updateDraft({ customSeparator: e.target.value })
                      }
                      placeholder="e.g. | "
                      className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-2 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {/* Fixed Text */}
          {draft.type === "fixed" && (
            <div>
              <label
                htmlFor="fixed-text-input"
                className="block text-xs font-medium text-[#9CA3AF] mb-1.5"
              >
                Fixed Text Value
              </label>
              <input
                id="fixed-text-input"
                type="text"
                value={draft.fixedText || ""}
                onChange={(e) => updateDraft({ fixedText: e.target.value })}
                placeholder="Enter constant text for all certificates..."
                className="h-9 w-full rounded-lg border border-[#252D3A] bg-[#0D1117] px-3 text-xs text-[#F9FAFB] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          )}

          {/* Formatting & Transformations */}
          {draft.type !== "unmapped" && (
            <div className="space-y-3 rounded-lg border border-[#252D3A] bg-[#161B26] p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#F9FAFB]">
                  Formatting &amp; Transformations
                </span>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[#9CA3AF] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.formatting?.trim !== false}
                    onChange={(e) =>
                      updateFormatting({ trim: e.target.checked })
                    }
                    className="accent-[#3B82F6]"
                  />
                  <span>Trim whitespace</span>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Text Case
                  </span>
                  <select
                    value={draft.formatting?.textCase || "none"}
                    onChange={(e) =>
                      updateFormatting({ textCase: e.target.value })
                    }
                    className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-1.5 text-[11px] text-[#F9FAFB]"
                  >
                    <option value="none">Original</option>
                    <option value="title">Title Case</option>
                    <option value="upper">UPPERCASE</option>
                    <option value="lower">lowercase</option>
                  </select>
                </label>

                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Date Format
                  </span>
                  <select
                    value={draft.formatting?.dateFormat || "none"}
                    onChange={(e) =>
                      updateFormatting({ dateFormat: e.target.value })
                    }
                    className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-1.5 text-[11px] text-[#F9FAFB]"
                  >
                    <option value="none">Original</option>
                    <option value="DD MMMM YYYY">10 December 2026</option>
                    <option value="MMMM D, YYYY">December 10, 2026</option>
                    <option value="MMM D, YYYY">Dec 10, 2026</option>
                    <option value="YYYY-MM-DD">2026-12-10</option>
                    <option value="DD/MM/YYYY">10/12/2026</option>
                    <option value="MM/DD/YYYY">12/10/2026</option>
                  </select>
                </label>

                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Number Format
                  </span>
                  <select
                    value={draft.formatting?.numberFormat || "none"}
                    onChange={(e) =>
                      updateFormatting({ numberFormat: e.target.value })
                    }
                    className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-1.5 text-[11px] text-[#F9FAFB]"
                  >
                    <option value="none">Original</option>
                    <option value="integer">Integer (1,000)</option>
                    <option value="decimal2">2 Decimals</option>
                    <option value="percent">Percent (%)</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Prefix
                  </span>
                  <input
                    type="text"
                    value={draft.formatting?.prefix || ""}
                    onChange={(e) =>
                      updateFormatting({ prefix: e.target.value })
                    }
                    placeholder="e.g. ID: "
                    className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-2 text-[11px] text-[#F9FAFB]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Suffix
                  </span>
                  <input
                    type="text"
                    value={draft.formatting?.suffix || ""}
                    onChange={(e) =>
                      updateFormatting({ suffix: e.target.value })
                    }
                    placeholder="e.g.  Cohort"
                    className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-2 text-[11px] text-[#F9FAFB]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-medium text-[#9CA3AF] mb-1">
                    Fallback Value
                  </span>
                  <input
                    type="text"
                    value={draft.fallback || ""}
                    onChange={(e) => updateDraft({ fallback: e.target.value })}
                    placeholder="If empty..."
                    className="h-8 w-full rounded-md border border-[#252D3A] bg-[#0D1117] px-2 text-[11px] text-[#F9FAFB]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Live Sample Output */}
          <div className="rounded-lg border border-[#3B82F6]/35 bg-[#3B82F6]/10 p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-medium text-[#93C5FD]">
                Sample Output (Current Participant)
              </span>
              {previewEval.isFallback && (
                <span className="text-[10px] text-amber-300">Fallback used</span>
              )}
            </div>
            <p className="text-sm font-semibold text-[#F9FAFB] break-words">
              {previewEval.isUnmapped
                ? `{{${placeholderKey}}} (Unmapped)`
                : previewEval.value || "(Empty)"}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#252D3A] bg-[#0D1117] px-5 py-3">
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              onClear(placeholderKey);
              onClose();
            }}
          >
            Clear Mapping
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleApply}>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Mapping</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
