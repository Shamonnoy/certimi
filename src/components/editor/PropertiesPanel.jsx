"use client";

import { useRef, useState } from "react";
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  Bold,
  ChevronDown,
  ChevronRight,
  Copy,
  Group,
  Italic,
  Link2,
  Link2Off,
  Lock,
  RotateCcw,
  Strikethrough,
  Trash2,
  Underline,
  Ungroup,
  Unlock,
  Upload,
} from "lucide-react";
import { CANVAS_PRESETS, FONT_FAMILIES } from "@/lib/mockData";
import { readImageFileSafely } from "@/lib/canvasGeometry";

function CollapsibleSection({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="border-b border-[#262626]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] hover:bg-[#1A1A1A] cursor-pointer"
        aria-expanded={open}
      >
        <span>{title}</span>
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 text-[#737373]" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-[#737373]" />
        )}
      </button>
      {open && <div className="px-4 pb-4 pt-1 space-y-3">{children}</div>}
    </section>
  );
}

function NumberField({
  label,
  value,
  onChange,
  onCommit,
  min,
  max,
  step = 1,
  suffix,
  decimal = false,
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState("");

  const formattedValue = Number.isFinite(value)
    ? decimal
      ? String(value)
      : String(Math.round(value))
    : "0";

  return (
    <label className="block">
      <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
        {label}
      </span>
      <div className="relative flex items-center">
        <input
          type="number"
          value={isFocused ? draft : formattedValue}
          min={min}
          max={max}
          step={step}
          onFocus={() => {
            setDraft(formattedValue);
            setIsFocused(true);
          }}
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            if (raw === "" || raw === "-" || raw === ".") return;
            const parsed = parseFloat(raw);
            if (!Number.isNaN(parsed)) {
              onChange(parsed, false);
            }
          }}
          onBlur={() => {
            setIsFocused(false);
            const parsed = parseFloat(draft);
            if (draft !== "" && !Number.isNaN(parsed)) {
              onChange(parsed, false);
              onCommit?.();
            } else {
              setDraft(formattedValue);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            }
          }}
          className="h-8 w-full rounded-md border border-[#262626] bg-[#111111] px-2.5 text-xs text-[#FAFAFA] tabular-nums focus:border-[#4F46E5] focus:outline-none"
        />
        {suffix && (
          <span className="pointer-events-none absolute right-2 text-[10px] text-[#737373]">
            {suffix}
          </span>
        )}
      </div>
    </label>
  );
}

function AlignmentBar({ onAlign, showDistribute = false }) {
  const buttons = [
    { id: "left", icon: AlignStartVertical, label: "Align left" },
    { id: "center-h", icon: AlignCenterVertical, label: "Align center horizontally" },
    { id: "right", icon: AlignEndVertical, label: "Align right" },
    { id: "top", icon: AlignStartHorizontal, label: "Align top" },
    { id: "center-v", icon: AlignCenterHorizontal, label: "Align center vertically" },
    { id: "bottom", icon: AlignEndHorizontal, label: "Align bottom" },
  ];

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-6 gap-1 rounded-md border border-[#262626] bg-[#111111] p-1">
        {buttons.map((b) => {
          const Icon = b.icon;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onAlign(b.id)}
              title={b.label}
              aria-label={b.label}
              className="flex h-6 items-center justify-center rounded text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onAlign("center-canvas")}
          className="flex-1 h-7 rounded-md border border-[#262626] bg-[#111111] text-[11px] font-medium text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
        >
          Center on Certificate
        </button>
        {showDistribute && (
          <>
            <button
              type="button"
              onClick={() => onAlign("distribute-h")}
              className="h-7 px-2 rounded-md border border-[#262626] bg-[#111111] text-[11px] font-medium text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
              title="Distribute Horizontally"
            >
              Dist H
            </button>
            <button
              type="button"
              onClick={() => onAlign("distribute-v")}
              className="h-7 px-2 rounded-md border border-[#262626] bg-[#111111] text-[11px] font-medium text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
              title="Distribute Vertically"
            >
              Dist V
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function PropertiesPanel({
  selectedElements = [],
  canvasDimensions,
  canvasPreset,
  canvasBackground = "#FFFFFF",
  showGrid,
  snapToGrid,
  onChangePreset,
  onChangeDimensions,
  onChangeCanvasBackground,
  onToggleGrid,
  onToggleSnap,
  onChangeElement,
  onCommitHistory,
  onDeleteElements,
  onDuplicateElements,
  onAlign,
  onGroup,
  onUngroup,
  compact = false,
}) {
  const imageInputRef = useRef(null);
  const [imageError, setImageError] = useState(null);

  // 1. No Selection -> General Canvas Properties
  if (selectedElements.length === 0) {
    return (
      <div className={compact ? "text-xs" : ""}>
        <div className="border-b border-[#262626] px-4 py-3 bg-[#1A1A1A]">
          <p className="text-xs font-semibold text-[#FAFAFA]">
            Canvas Settings
          </p>
          <p className="text-[11px] text-[#A3A3A3]">
            Certificate size, background &amp; guides
          </p>
        </div>

        <CollapsibleSection title="Certificate Dimensions" defaultOpen>
          <label className="block">
            <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
              Paper Preset
            </span>
            <select
              value={canvasPreset}
              onChange={(e) => onChangePreset(e.target.value)}
              className="h-8 w-full rounded-md border border-[#262626] bg-[#111111] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
            >
              {Object.values(CANVAS_PRESETS).map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
              <option value="custom">Custom Size</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2.5">
            <NumberField
              label="Width"
              value={canvasDimensions?.width ?? 842}
              min={200}
              max={2400}
              onChange={(w) =>
                onChangeDimensions({
                  width: Math.max(200, Math.min(2400, w)),
                  height: canvasDimensions?.height ?? 595,
                })
              }
              suffix="px"
            />
            <NumberField
              label="Height"
              value={canvasDimensions?.height ?? 595}
              min={200}
              max={2400}
              onChange={(h) =>
                onChangeDimensions({
                  width: canvasDimensions?.width ?? 842,
                  height: Math.max(200, Math.min(2400, h)),
                })
              }
              suffix="px"
            />
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Surface & Workspace" defaultOpen>
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-medium text-[#A3A3A3]">
                Certificate Background
              </span>
              {canvasBackground !== "#FFFFFF" && (
                <button
                  type="button"
                  onClick={() => onChangeCanvasBackground("#FFFFFF")}
                  className="text-[11px] text-[#818CF8] hover:underline cursor-pointer"
                >
                  Reset #FFFFFF
                </button>
              )}
            </div>
            <div className="flex h-8 items-center gap-2 rounded-md border border-[#262626] bg-[#111111] px-2">
              <input
                type="color"
                aria-label="Certificate background color"
                value={canvasBackground}
                onChange={(e) => onChangeCanvasBackground(e.target.value)}
                className="h-5 w-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] uppercase text-[#A3A3A3]">
                {canvasBackground}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs text-[#E5E5E5]">Show Alignment Grid</span>
              <input
                type="checkbox"
                checked={showGrid}
                onChange={onToggleGrid}
                className="accent-[#4F46E5] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs text-[#E5E5E5]">Snap to Grid (12px)</span>
              <input
                type="checkbox"
                checked={snapToGrid}
                onChange={onToggleSnap}
                className="accent-[#4F46E5] cursor-pointer"
              />
            </label>
          </div>
        </CollapsibleSection>
      </div>
    );
  }

  // 2. Multi-Selection -> Group & Alignment Controls
  if (selectedElements.length > 1) {
    const hasGrouped = selectedElements.some((el) => Boolean(el.groupId));
    return (
      <div className={compact ? "text-xs" : ""}>
        <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3 bg-[#1A1A1A]">
          <div>
            <p className="text-xs font-semibold text-[#FAFAFA]">
              {selectedElements.length} Elements Selected
            </p>
            <p className="text-[11px] text-[#A3A3A3]">
              Multi-selection actions
            </p>
          </div>
        </div>

        <CollapsibleSection title="Group & Actions" defaultOpen>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onGroup}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#262626] bg-[#111111] text-xs font-medium text-[#FAFAFA] hover:border-[#4F46E5] hover:text-[#818CF8] cursor-pointer"
            >
              <Group className="h-3.5 w-3.5" />
              <span>Group</span>
            </button>
            <button
              type="button"
              onClick={onUngroup}
              disabled={!hasGrouped}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#262626] bg-[#111111] text-xs font-medium text-[#FAFAFA] hover:border-[#4F46E5] hover:text-[#818CF8] disabled:opacity-40 cursor-pointer"
            >
              <Ungroup className="h-3.5 w-3.5" />
              <span>Ungroup</span>
            </button>
            <button
              type="button"
              onClick={onDuplicateElements}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#262626] bg-[#111111] text-xs font-medium text-[#FAFAFA] hover:bg-[#1A1A1A] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              onClick={onDeleteElements}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#262626] bg-[#111111] text-xs font-medium text-[#F87171] hover:border-[#EF4444]/40 hover:bg-[#EF4444]/10 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </CollapsibleSection>

        <CollapsibleSection title="Alignment & Distribution" defaultOpen>
          <AlignmentBar
            onAlign={onAlign}
            showDistribute={selectedElements.length >= 3}
          />
        </CollapsibleSection>
      </div>
    );
  }

  // 3. Single Element Selected
  const element = selectedElements[0];
  const update = (patch, recordHistory = true) =>
    onChangeElement(element.id, patch, recordHistory);
  const isBackground = element.type === "background";
  const isShape = element.type === "shape";
  const isImage = element.type === "image";
  const isTextLike =
    element.type === "text" ||
    element.type === "placeholder" ||
    element.type === "signature";

  const hasTransparentBg =
    !element.backgroundColor || element.backgroundColor === "transparent";

  const handleReplaceImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImageError(null);
    try {
      const res = await readImageFileSafely(file);
      update({ src: res.src, name: res.name || element.name });
    } catch (err) {
      setImageError(err.message || "Failed to load image.");
    }
  };

  return (
    <div className={compact ? "text-xs" : ""}>
      {/* Selected Element Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#262626] px-4 py-3 bg-[#1A1A1A]">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[#FAFAFA]">
            {element.name}
          </p>
          <p className="text-[11px] capitalize text-[#A3A3A3]">
            {element.type} element
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => update({ locked: !element.locked })}
            className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors cursor-pointer ${
              element.locked
                ? "border-[#4F46E5] bg-[#4F46E5]/15 text-[#818CF8]"
                : "border-[#262626] bg-[#141414] text-[#A3A3A3] hover:text-[#FAFAFA]"
            }`}
            title={element.locked ? "Unlock element" : "Lock element"}
          >
            {element.locked ? (
              <>
                <Lock className="h-3 w-3" />
                <span>Locked</span>
              </>
            ) : (
              <>
                <Unlock className="h-3 w-3" />
                <span>Lock</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDuplicateElements}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#262626] bg-[#141414] text-[#A3A3A3] hover:text-[#FAFAFA] cursor-pointer"
            title="Duplicate element"
            aria-label={`Duplicate ${element.name}`}
          >
            <Copy className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onDeleteElements}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#262626] bg-[#141414] text-[#A3A3A3] hover:border-[#EF4444]/40 hover:bg-[#EF4444]/10 hover:text-[#F87171] cursor-pointer"
            title="Delete element"
            aria-label={`Delete ${element.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Alignment */}
      <CollapsibleSection title="Align on Certificate" defaultOpen={false}>
        <AlignmentBar onAlign={onAlign} />
      </CollapsibleSection>

      {/* Layout & Transform */}
      <CollapsibleSection title="Layout & Transform" defaultOpen>
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            label="Position X"
            value={element.x}
            onChange={(val, rec = true) => update({ x: val }, rec)}
            onCommit={onCommitHistory}
            suffix="px"
          />
          <NumberField
            label="Position Y"
            value={element.y}
            onChange={(val, rec = true) => update({ y: val }, rec)}
            onCommit={onCommitHistory}
            suffix="px"
          />
          <NumberField
            label="Width"
            value={element.width}
            min={8}
            onChange={(val, rec = true) => {
              const nextW = Math.max(8, val);
              if (element.aspectLocked && element.width > 0) {
                const ratio = element.height / element.width;
                update({ width: nextW, height: Math.max(2, Math.round(nextW * ratio)) }, rec);
              } else {
                update({ width: nextW }, rec);
              }
            }}
            onCommit={onCommitHistory}
            suffix="px"
          />
          <NumberField
            label="Height"
            value={element.height}
            min={1}
            onChange={(val, rec = true) => {
              const nextH = Math.max(1, val);
              if (element.aspectLocked && element.height > 0) {
                const ratio = element.width / element.height;
                update({ height: nextH, width: Math.max(8, Math.round(nextH * ratio)) }, rec);
              } else {
                update({ height: nextH }, rec);
              }
            }}
            onCommit={onCommitHistory}
            suffix="px"
          />
        </div>

        <button
          type="button"
          onClick={() => update({ aspectLocked: !element.aspectLocked })}
          className={`inline-flex h-7 w-full items-center justify-center gap-1.5 rounded-md border text-[11px] font-medium cursor-pointer ${
            element.aspectLocked
              ? "border-[#4F46E5] bg-[#4F46E5]/15 text-[#818CF8]"
              : "border-[#262626] bg-[#111111] text-[#A3A3A3] hover:text-[#FAFAFA]"
          }`}
        >
          {element.aspectLocked ? (
            <>
              <Link2 className="h-3.5 w-3.5" />
              <span>Aspect Ratio Locked</span>
            </>
          ) : (
            <>
              <Link2Off className="h-3.5 w-3.5" />
              <span>Lock Aspect Ratio</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2.5 items-end">
          <div className="flex items-end gap-1">
            <div className="flex-1">
              <NumberField
                label="Rotation"
                value={element.rotation}
                min={-180}
                max={180}
                onChange={(val, rec = true) => update({ rotation: val }, rec)}
                onCommit={onCommitHistory}
                suffix="°"
              />
            </div>
            <button
              type="button"
              onClick={() => update({ rotation: 0 })}
              title="Reset rotation to 0°"
              aria-label="Reset rotation"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#262626] bg-[#111111] text-[#A3A3A3] hover:text-[#FAFAFA] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-medium text-[#A3A3A3]">
                Opacity
              </span>
              <span className="text-[11px] font-medium text-[#FAFAFA] tabular-nums">
                {element.opacity ?? 100}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={element.opacity ?? 100}
              onChange={(e) => update({ opacity: Number(e.target.value) }, false)}
              onPointerUp={() => onCommitHistory?.()}
              onKeyUp={() => onCommitHistory?.()}
              onBlur={() => onCommitHistory?.()}
              aria-label="Opacity"
              className="mt-2 h-1.5 w-full cursor-pointer accent-[#4F46E5]"
            />
          </div>
        </div>
      </CollapsibleSection>

      {/* Image Upload & Crop Properties */}
      {(isImage || element.type === "signature" || isBackground) && (
        <CollapsibleSection title="Image & Media" defaultOpen={isImage}>
          <input
            ref={imageInputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleReplaceImage}
            className="hidden"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="flex-1 inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#262626] bg-[#111111] px-2.5 text-xs font-medium text-[#FAFAFA] hover:border-[#4F46E5] hover:text-[#818CF8] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{element.src ? "Replace Image" : "Upload Image"}</span>
            </button>
            {element.src && (
              <button
                type="button"
                onClick={() => update({ src: null })}
                className="inline-flex h-8 items-center justify-center rounded-md border border-[#262626] bg-[#111111] px-2.5 text-xs text-[#F87171] hover:bg-[#EF4444]/10 cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>

          {imageError && (
            <p className="text-[11px] text-[#FCA5A5]">{imageError}</p>
          )}

          {element.src && (
            <div className="space-y-2.5 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
                    Fit Mode
                  </span>
                  <select
                    value={element.objectFit || "contain"}
                    onChange={(e) => update({ objectFit: e.target.value })}
                    className="h-8 w-full rounded-md border border-[#262626] bg-[#111111] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
                  >
                    <option value="contain">Contain</option>
                    <option value="cover">Cover (Crop)</option>
                  </select>
                </label>

                <NumberField
                  label="Crop Zoom"
                  value={element.cropZoom ?? 100}
                  min={100}
                  max={250}
                  onChange={(val, rec = true) =>
                    update({ cropZoom: Math.max(100, Math.min(250, val)) }, rec)
                  }
                  onCommit={onCommitHistory}
                  suffix="%"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
                    Crop X ({element.cropX ?? 50}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={element.cropX ?? 50}
                    onChange={(e) => update({ cropX: Number(e.target.value) }, false)}
                    onPointerUp={() => onCommitHistory?.()}
                    onKeyUp={() => onCommitHistory?.()}
                    onBlur={() => onCommitHistory?.()}
                    className="h-1.5 w-full cursor-pointer accent-[#4F46E5]"
                  />
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
                    Crop Y ({element.cropY ?? 50}%)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={element.cropY ?? 50}
                    onChange={(e) => update({ cropY: Number(e.target.value) }, false)}
                    onPointerUp={() => onCommitHistory?.()}
                    onKeyUp={() => onCommitHistory?.()}
                    onBlur={() => onCommitHistory?.()}
                    className="h-1.5 w-full cursor-pointer accent-[#4F46E5]"
                  />
                </div>
              </div>
            </div>
          )}
        </CollapsibleSection>
      )}

      {/* Typography & Content */}
      {isTextLike && (
        <CollapsibleSection title="Typography & Content" defaultOpen>
          <div>
            <label
              htmlFor="prop-text-content"
              className="block text-[11px] font-medium text-[#A3A3A3] mb-1"
            >
              Text Content (or {"{{placeholder}}"})
            </label>
            <textarea
              id="prop-text-content"
              rows={2}
              value={element.text || ""}
              onChange={(e) => update({ text: e.target.value }, false)}
              onBlur={() => onCommitHistory?.()}
              className="w-full rounded-md border border-[#262626] bg-[#111111] px-2.5 py-1.5 text-xs text-[#FAFAFA] placeholder:text-[#737373] focus:border-[#4F46E5] focus:outline-none resize-y"
              placeholder="Enter text or {{placeholder}}"
            />
          </div>

          <div>
            <label
              htmlFor="prop-font-family"
              className="block text-[11px] font-medium text-[#A3A3A3] mb-1"
            >
              Font Family
            </label>
            <select
              id="prop-font-family"
              value={element.fontFamily}
              onChange={(e) => update({ fontFamily: e.target.value })}
              className="h-8 w-full rounded-md border border-[#262626] bg-[#111111] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
            >
              {FONT_FAMILIES.map((font) => (
                <option key={font.value} value={font.value}>
                  {font.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <NumberField
              label="Font Size"
              value={element.fontSize}
              min={8}
              max={96}
              onChange={(val, rec = true) => update({ fontSize: Math.max(8, val) }, rec)}
              onCommit={onCommitHistory}
              suffix="px"
            />
            <label className="block">
              <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
                Font Weight
              </span>
              <select
                value={element.fontWeight || "400"}
                onChange={(e) => update({ fontWeight: e.target.value })}
                className="h-8 w-full rounded-md border border-[#262626] bg-[#111111] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
              >
                <option value="400">Regular (400)</option>
                <option value="500">Medium (500)</option>
                <option value="600">Semibold (600)</option>
                <option value="700">Bold (700)</option>
              </select>
            </label>
          </div>

          {/* Style toggles: Bold, Italic, Underline, Strikethrough */}
          <div className="grid grid-cols-4 gap-1 rounded-md border border-[#262626] bg-[#111111] p-0.5">
            <button
              type="button"
              onClick={() =>
                update({
                  fontWeight: element.fontWeight === "700" ? "400" : "700",
                })
              }
              aria-label="Bold"
              className={`flex h-7 items-center justify-center rounded cursor-pointer ${
                element.fontWeight === "700"
                  ? "bg-[#1A1A1A] text-[#818CF8]"
                  : "text-[#A3A3A3] hover:text-[#FAFAFA]"
              }`}
            >
              <Bold className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                update({
                  fontStyle: element.fontStyle === "italic" ? "normal" : "italic",
                })
              }
              aria-label="Italic"
              className={`flex h-7 items-center justify-center rounded cursor-pointer ${
                element.fontStyle === "italic"
                  ? "bg-[#1A1A1A] text-[#818CF8]"
                  : "text-[#A3A3A3] hover:text-[#FAFAFA]"
              }`}
            >
              <Italic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                update({
                  textDecoration:
                    element.textDecoration === "underline"
                      ? "none"
                      : "underline",
                })
              }
              aria-label="Underline"
              className={`flex h-7 items-center justify-center rounded cursor-pointer ${
                element.textDecoration === "underline"
                  ? "bg-[#1A1A1A] text-[#818CF8]"
                  : "text-[#A3A3A3] hover:text-[#FAFAFA]"
              }`}
            >
              <Underline className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                update({
                  textDecoration:
                    element.textDecoration === "line-through"
                      ? "none"
                      : "line-through",
                })
              }
              aria-label="Strikethrough"
              className={`flex h-7 items-center justify-center rounded cursor-pointer ${
                element.textDecoration === "line-through"
                  ? "bg-[#1A1A1A] text-[#818CF8]"
                  : "text-[#A3A3A3] hover:text-[#FAFAFA]"
              }`}
            >
              <Strikethrough className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 items-end">
            <div>
              <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
                Alignment
              </span>
              <div className="grid grid-cols-3 rounded-md border border-[#262626] bg-[#111111] p-0.5">
                {[
                  { value: "left", icon: AlignLeft, label: "Align left" },
                  { value: "center", icon: AlignCenter, label: "Align center" },
                  { value: "right", icon: AlignRight, label: "Align right" },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = (element.textAlign || "center") === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => update({ textAlign: opt.value })}
                      aria-label={opt.label}
                      className={`flex h-6 items-center justify-center rounded transition-colors cursor-pointer ${
                        active
                          ? "bg-[#1A1A1A] text-[#818CF8]"
                          : "text-[#737373] hover:text-[#FAFAFA]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="prop-text-color"
                className="block text-[11px] font-medium text-[#A3A3A3] mb-1"
              >
                Text Color
              </label>
              <div className="flex h-8 items-center gap-2 rounded-md border border-[#262626] bg-[#111111] px-2">
                <input
                  id="prop-text-color"
                  type="color"
                  value={element.color || "#111827"}
                  onChange={(e) => update({ color: e.target.value })}
                  className="h-5 w-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px] uppercase text-[#A3A3A3]">
                  {element.color || "#111827"}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <NumberField
              label="Line Height"
              value={element.lineHeight ?? 1.35}
              min={0.8}
              max={3}
              step={0.05}
              decimal
              onChange={(val, rec = true) =>
                update({ lineHeight: Math.max(0.8, Math.min(3, val)) }, rec)
              }
              onCommit={onCommitHistory}
            />
            <NumberField
              label="Letter Spacing"
              value={element.letterSpacing ?? 0}
              min={-4}
              max={20}
              step={0.5}
              decimal
              onChange={(val, rec = true) => update({ letterSpacing: val }, rec)}
              onCommit={onCommitHistory}
              suffix="px"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
                Text Transform
              </span>
              <select
                value={element.textTransform || "none"}
                onChange={(e) => update({ textTransform: e.target.value })}
                className="h-8 w-full rounded-md border border-[#262626] bg-[#111111] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
              >
                <option value="none">None</option>
                <option value="uppercase">UPPERCASE</option>
                <option value="lowercase">lowercase</option>
                <option value="capitalize">Capitalize</option>
              </select>
            </label>

            <NumberField
              label="Text Outline"
              value={element.textOutlineWidth ?? 0}
              min={0}
              max={6}
              step={0.5}
              decimal
              onChange={(val, rec = true) =>
                update({ textOutlineWidth: Math.max(0, val) }, rec)
              }
              onCommit={onCommitHistory}
              suffix="px"
            />
          </div>
          {(element.textOutlineWidth ?? 0) > 0 && (
            <div>
              <label
                htmlFor="prop-text-outline-color"
                className="block text-[11px] font-medium text-[#A3A3A3] mb-1"
              >
                Outline Color
              </label>
              <div className="flex h-8 items-center gap-2 rounded-md border border-[#262626] bg-[#111111] px-2">
                <input
                  id="prop-text-outline-color"
                  type="color"
                  value={element.textOutlineColor || "#FFFFFF"}
                  onChange={(e) => update({ textOutlineColor: e.target.value })}
                  className="h-5 w-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[11px] uppercase text-[#A3A3A3]">
                  {element.textOutlineColor || "#FFFFFF"}
                </span>
              </div>
            </div>
          )}
        </CollapsibleSection>
      )}

      {/* Background, Border & Shadow */}
      <CollapsibleSection
        title="Fill, Border & Shadow"
        defaultOpen={isBackground || isShape}
      >
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-medium text-[#A3A3A3]">
              Fill / Background Color
            </span>
            <button
              type="button"
              onClick={() =>
                update({
                  backgroundColor: hasTransparentBg ? "#FFFFFF" : "transparent",
                })
              }
              className="text-[11px] font-medium text-[#818CF8] hover:underline cursor-pointer"
            >
              {hasTransparentBg ? "Set fill" : "Clear fill"}
            </button>
          </div>
          {hasTransparentBg ? (
            <div className="flex h-8 items-center rounded-md border border-dashed border-[#262626] bg-[#111111] px-2.5 text-xs text-[#737373]">
              Transparent
            </div>
          ) : (
            <div className="flex h-8 items-center gap-2 rounded-md border border-[#262626] bg-[#111111] px-2">
              <input
                type="color"
                aria-label="Background color"
                value={element.backgroundColor}
                onChange={(e) => update({ backgroundColor: e.target.value })}
                className="h-5 w-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] uppercase text-[#A3A3A3]">
                {element.backgroundColor}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            label="Border Width"
            value={element.borderWidth ?? 0}
            min={0}
            max={24}
            onChange={(val, rec = true) => update({ borderWidth: Math.max(0, val) }, rec)}
            onCommit={onCommitHistory}
            suffix="px"
          />
          <NumberField
            label="Corner Radius"
            value={element.borderRadius ?? 0}
            min={0}
            max={9999}
            onChange={(val, rec = true) => update({ borderRadius: Math.max(0, val) }, rec)}
            onCommit={onCommitHistory}
            suffix="px"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block">
            <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
              Border Style
            </span>
            <select
              value={element.borderStyle || "solid"}
              onChange={(e) => update({ borderStyle: e.target.value })}
              className="h-8 w-full rounded-md border border-[#262626] bg-[#111111] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
            >
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="double">Double</option>
            </select>
          </label>

          <div>
            <label
              htmlFor="prop-border-color"
              className="block text-[11px] font-medium text-[#A3A3A3] mb-1"
            >
              Border Color
            </label>
            <div className="flex h-8 items-center gap-2 rounded-md border border-[#262626] bg-[#111111] px-2">
              <input
                id="prop-border-color"
                type="color"
                value={element.borderColor || "#E5E5E5"}
                onChange={(e) => update({ borderColor: e.target.value })}
                className="h-5 w-5 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] uppercase text-[#A3A3A3]">
                {element.borderColor || "#E5E5E5"}
              </span>
            </div>
          </div>
        </div>

        <label className="block">
          <span className="block text-[11px] font-medium text-[#A3A3A3] mb-1">
            Shadow
          </span>
          <select
            value={element.shadow || "none"}
            onChange={(e) => update({ shadow: e.target.value })}
            className="h-8 w-full rounded-md border border-[#262626] bg-[#111111] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
          >
            <option value="none">None</option>
            <option value="sm">Subtle</option>
            <option value="md">Medium</option>
            <option value="lg">Elevated</option>
          </select>
        </label>
      </CollapsibleSection>
    </div>
  );
}
