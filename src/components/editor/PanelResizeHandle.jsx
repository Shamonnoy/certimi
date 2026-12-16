"use client";

import { useRef, useState } from "react";

/**
 * Draggable vertical divider for resizing editor side panels.
 * Double-click (or press Home) to reset to the default width.
 */
export default function PanelResizeHandle({
  side = "left", // "left" = panel is on the left of the handle; "right" = panel is on the right of the handle
  value,
  min,
  max,
  defaultValue,
  onChange,
  onCommit,
  label = "Resize panel",
}) {
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(value);
  const latestWidthRef = useRef(value);

  const clamp = (w) => Math.max(min, Math.min(max, Math.round(w)));

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    startXRef.current = e.clientX;
    startWidthRef.current = value;
    latestWidthRef.current = value;
    setDragging(true);

    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    const onPointerMove = (moveEvent) => {
      const delta = moveEvent.clientX - startXRef.current;
      const nextWidth = clamp(
        side === "left"
          ? startWidthRef.current + delta
          : startWidthRef.current - delta
      );
      latestWidthRef.current = nextWidth;
      onChange(nextWidth);
    };

    const onPointerUp = () => {
      setDragging(false);
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      if (onCommit) {
        onCommit(latestWidthRef.current);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const handleDoubleClick = () => {
    const reset = clamp(defaultValue);
    onChange(reset);
    if (onCommit) onCommit(reset);
  };

  const handleKeyDown = (e) => {
    const step = e.shiftKey ? 32 : 12;
    let next = null;
    if (e.key === "ArrowLeft") {
      next = clamp(side === "left" ? value - step : value + step);
    } else if (e.key === "ArrowRight") {
      next = clamp(side === "left" ? value + step : value - step);
    } else if (e.key === "Home") {
      next = clamp(defaultValue);
    }
    if (next !== null) {
      e.preventDefault();
      onChange(next);
      if (onCommit) onCommit(next);
    }
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      tabIndex={0}
      title={`${label} (drag or double-click to reset)`}
      onPointerDown={handlePointerDown}
      onDoubleClick={handleDoubleClick}
      onKeyDown={handleKeyDown}
      className={`hidden lg:flex relative w-1.5 -mx-0.5 shrink-0 cursor-col-resize items-center justify-center select-none z-30 group focus:outline-none ${
        dragging ? "bg-[#4F46E5]/30" : "hover:bg-[#4F46E5]/20"
      }`}
    >
      <div
        className={`h-10 w-0.5 rounded-full transition-colors ${
          dragging
            ? "bg-[#818CF8]"
            : "bg-transparent group-hover:bg-[#818CF8]/80 group-focus-visible:bg-[#818CF8]"
        }`}
      />
    </div>
  );
}
