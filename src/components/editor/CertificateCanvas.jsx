"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Grid3x3,
  Hand,
  Magnet,
  Maximize2,
  MousePointer2,
  RotateCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { CANVAS_PRESETS } from "@/lib/mockData";
import {
  computeResizedRect,
  computeSmartGuides,
  getBoundingBox,
  snapValue,
} from "@/lib/canvasGeometry";
import { CertificateElementContent } from "@/components/templates/CertificatePreview";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

function CanvasTooltip({ label, shortcut, children }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="bottom">
        <span>{label}</span>
        {shortcut && (
          <kbd className="rounded bg-border px-1 py-0.2 font-mono text-[10px] text-muted-foreground">
            {shortcut}
          </kbd>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

const RESIZE_HANDLES = [
  { id: "nw", cursor: "nwse-resize", posClass: "-left-1.5 -top-1.5" },
  { id: "n", cursor: "ns-resize", posClass: "left-1/2 -translate-x-1/2 -top-1.5" },
  { id: "ne", cursor: "nesw-resize", posClass: "-right-1.5 -top-1.5" },
  { id: "e", cursor: "ew-resize", posClass: "-right-1.5 top-1/2 -translate-y-1/2" },
  { id: "se", cursor: "nwse-resize", posClass: "-right-1.5 -bottom-1.5" },
  { id: "s", cursor: "ns-resize", posClass: "left-1/2 -translate-x-1/2 -bottom-1.5" },
  { id: "sw", cursor: "nesw-resize", posClass: "-left-1.5 -bottom-1.5" },
  { id: "w", cursor: "ew-resize", posClass: "-left-1.5 top-1/2 -translate-y-1/2" },
];

export default function CertificateCanvas({
  elements,
  selectedIds,
  canvasDimensions,
  canvasPreset,
  canvasBackground = "#FFFFFF",
  zoom,
  showGrid,
  snapToGrid,
  activeTool = "select",
  showPlaceholderBadges,
  activeRecord = null,
  columnMappings = {},
  headers = [],
  onClickUnresolved,
  editingId,
  onStartInlineEdit,
  onFinishInlineEdit,
  onSelectIds,
  onBatchUpdateElements,
  onCommitSnapshot,
  onChangePreset,
  onToggleGrid,
  onToggleSnap,
  onSetTool,
  onZoomIn,
  onZoomOut,
  onZoomActual,
  onFitToScreen,
  restoredScroll = null,
  onScrollPositionChange,
}) {
  const scrollContainerRef = useRef(null);
  const artboardRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const [guides, setGuides] = useState([]);
  const [marquee, setMarquee] = useState(null);
  const [spacePressed, setSpacePressed] = useState(false);

  useLayoutEffect(() => {
    if (!restoredScroll || !scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    container.scrollLeft = restoredScroll.left || 0;
    container.scrollTop = restoredScroll.top || 0;
  }, [restoredScroll]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        tag === "button" ||
        tag === "a" ||
        target?.isContentEditable ||
        target?.closest?.('button, a, [role="button"], input, textarea, select')
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e) => {
      if (e.code === "Space") {
        setSpacePressed(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const handleZoomKeyDown = (e) => {
    if (
      e.defaultPrevented ||
      !(e.ctrlKey || e.metaKey) ||
      e.altKey ||
      editingId ||
      e.target?.isContentEditable ||
      e.target?.closest?.('input, textarea, select, [role="textbox"]')
    ) {
      return;
    }

    const action =
      e.key === "=" || e.key === "+"
        ? onZoomIn
        : e.key === "-"
          ? onZoomOut
          : e.key === "0"
            ? onFitToScreen
            : null;
    if (action) {
      e.preventDefault();
      action();
    }
  };

  const isPanMode = activeTool === "pan" || spacePressed;
  const dims = canvasDimensions || { width: 842, height: 595 };

  const resolveGroupSelection = (targetElement, isCtrl) => {
    const groupMembers = targetElement.groupId
      ? elements
          .filter((el) => el.groupId === targetElement.groupId && !el.locked)
          .map((el) => el.id)
      : [targetElement.id];

    if (isCtrl) {
      const allIncluded = groupMembers.every((id) => selectedIds.includes(id));
      if (allIncluded) {
        return selectedIds.filter((id) => !groupMembers.includes(id));
      }
      return Array.from(new Set([...selectedIds, ...groupMembers]));
    }

    if (selectedIds.includes(targetElement.id) && selectedIds.length > 1) {
      return selectedIds;
    }
    return groupMembers;
  };

  const handleWorkspacePointerDown = (e) => {
    if (isPanMode || e.button === 1) {
      e.preventDefault();
      const container = scrollContainerRef.current;
      if (!container) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const startScrollLeft = container.scrollLeft;
      const startScrollTop = container.scrollTop;

      const onMove = (me) => {
        container.scrollLeft = startScrollLeft - (me.clientX - startX);
        container.scrollTop = startScrollTop - (me.clientY - startY);
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      return;
    }

    // Marquee selection on artboard or workspace
    if (e.button !== 0) return;
    const artboard = artboardRef.current;
    if (!artboard) {
      onSelectIds([]);
      return;
    }

    const rect = artboard.getBoundingClientRect();
    const startCanvasX = (e.clientX - rect.left) / zoom;
    const startCanvasY = (e.clientY - rect.top) / zoom;

    let moved = false;
    const onMove = (me) => {
      const curX = (me.clientX - rect.left) / zoom;
      const curY = (me.clientY - rect.top) / zoom;
      if (Math.abs(curX - startCanvasX) > 4 || Math.abs(curY - startCanvasY) > 4) {
        moved = true;
      }
      if (!moved) return;

      const box = {
        x: Math.min(startCanvasX, curX),
        y: Math.min(startCanvasY, curY),
        width: Math.abs(curX - startCanvasX),
        height: Math.abs(curY - startCanvasY),
      };
      setMarquee(box);

      const hits = elements
        .filter((el) => {
          if (el.visible === false || el.locked) return false;
          return (
            el.x < box.x + box.width &&
            el.x + el.width > box.x &&
            el.y < box.y + box.height &&
            el.y + el.height > box.y
          );
        })
        .map((el) => el.id);

      onSelectIds(hits);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (!moved) {
        onSelectIds([]);
      }
      setMarquee(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startDragElement = (e, element) => {
    if (isPanMode) return;
    e.stopPropagation();

    // Prevent accidental selection of locked elements on canvas
    if (element.locked) return;
    if (editingId === element.id) return;

    const isCtrl = e.ctrlKey || e.metaKey;
    const nextSelected = resolveGroupSelection(element, isCtrl);
    onSelectIds(nextSelected);

    if (isCtrl) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const activeElements = elements.filter(
      (el) => nextSelected.includes(el.id) && !el.locked
    );
    if (activeElements.length === 0) return;

    const initialPositions = new Map(
      activeElements.map((el) => [el.id, { x: el.x, y: el.y }])
    );
    const initialBounds = getBoundingBox(activeElements);
    const otherElements = elements.filter((el) => !nextSelected.includes(el.id));

    let moved = false;
    let latestElements = elements;

    const onPointerMove = (moveEvent) => {
      let dx = (moveEvent.clientX - startX) / zoom;
      let dy = (moveEvent.clientY - startY) / zoom;

      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        moved = true;
      }

      if (snapToGrid) {
        const snappedX = snapValue(initialBounds.x + dx, 12);
        const snappedY = snapValue(initialBounds.y + dy, 12);
        dx = snappedX - initialBounds.x;
        dy = snappedY - initialBounds.y;
        setGuides([]);
      } else {
        const movingRect = {
          x: initialBounds.x + dx,
          y: initialBounds.y + dy,
          width: initialBounds.width,
          height: initialBounds.height,
        };
        const smart = computeSmartGuides(movingRect, otherElements, dims, 5);
        dx += smart.snapDx;
        dy += smart.snapDy;
        setGuides(smart.guides);
      }

      const patchMap = new Map();
      for (const el of activeElements) {
        const orig = initialPositions.get(el.id);
        patchMap.set(el.id, {
          x: Math.round(orig.x + dx),
          y: Math.round(orig.y + dy),
        });
      }

      latestElements = elements.map((el) =>
        patchMap.has(el.id) ? { ...el, ...patchMap.get(el.id) } : el
      );
      onBatchUpdateElements(latestElements, false);
    };

    const onPointerUp = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      setGuides([]);
      if (moved) {
        onCommitSnapshot(latestElements);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const startResize = (e, handle, targetRect, targetElements) => {
    e.stopPropagation();
    e.preventDefault();

    const startX = e.clientX;
    const startY = e.clientY;
    const initialBounds = { ...targetRect };
    const initialMap = new Map(
      targetElements.map((el) => [
        el.id,
        {
          x: el.x,
          y: el.y,
          width: el.width,
          height: el.height,
          aspectLocked: el.aspectLocked,
        },
      ])
    );

    let moved = false;
    let latestElements = elements;

    const onPointerMove = (moveEvent) => {
      const dx = (moveEvent.clientX - startX) / zoom;
      const dy = (moveEvent.clientY - startY) / zoom;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        moved = true;
      }

      const singleLockedAspect =
        targetElements.length === 1 && targetElements[0].aspectLocked;
      const keepRatio = moveEvent.shiftKey || singleLockedAspect;

      const nextBounds = computeResizedRect(
        handle,
        initialBounds,
        dx,
        dy,
        keepRatio,
        targetElements.length === 1 ? 16 : 32,
        targetElements.length === 1 ? 2 : 16
      );

      if (snapToGrid) {
        nextBounds.width = Math.max(12, snapValue(nextBounds.width, 12));
        nextBounds.height = Math.max(2, snapValue(nextBounds.height, 12));
      }

      const scaleX = nextBounds.width / Math.max(1, initialBounds.width);
      const scaleY = nextBounds.height / Math.max(1, initialBounds.height);

      const patchMap = new Map();
      for (const el of targetElements) {
        const orig = initialMap.get(el.id);
        if (targetElements.length === 1) {
          patchMap.set(el.id, nextBounds);
        } else {
          patchMap.set(el.id, {
            x: Math.round(nextBounds.x + (orig.x - initialBounds.x) * scaleX),
            y: Math.round(nextBounds.y + (orig.y - initialBounds.y) * scaleY),
            width: Math.max(8, Math.round(orig.width * scaleX)),
            height: Math.max(2, Math.round(orig.height * scaleY)),
          });
        }
      }

      latestElements = elements.map((el) =>
        patchMap.has(el.id) ? { ...el, ...patchMap.get(el.id) } : el
      );
      onBatchUpdateElements(latestElements, false);
    };

    const onPointerUp = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      if (moved) {
        onCommitSnapshot(latestElements);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const startRotateElement = (e, element) => {
    e.stopPropagation();
    e.preventDefault();
    if (element.locked) return;

    const artboard = artboardRef.current;
    if (!artboard) return;
    const rect = artboard.getBoundingClientRect();
    const centerX = rect.left + (element.x + element.width / 2) * zoom;
    const centerY = rect.top + (element.y + element.height / 2) * zoom;

    let moved = false;
    let latestElements = elements;

    const onPointerMove = (moveEvent) => {
      moved = true;
      const rad = Math.atan2(
        moveEvent.clientY - centerY,
        moveEvent.clientX - centerX
      );
      let deg = Math.round((rad * 180) / Math.PI + 90);
      if (deg > 180) deg -= 360;
      if (deg < -180) deg += 360;

      if (moveEvent.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      } else if (Math.abs(deg) <= 3) {
        deg = 0;
      }

      latestElements = elements.map((el) =>
        el.id === element.id ? { ...el, rotation: deg } : el
      );
      onBatchUpdateElements(latestElements, false);
    };

    const onPointerUp = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      if (moved) {
        onCommitSnapshot(latestElements);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
  };

  const selectedUnlocked = elements.filter(
    (el) => selectedIds.includes(el.id) && !el.locked && el.visible !== false
  );
  const singleSelected =
    selectedUnlocked.length === 1 ? selectedUnlocked[0] : null;
  const multiBounds =
    selectedUnlocked.length > 1 ? getBoundingBox(selectedUnlocked) : null;

  return (
    <section
      aria-label="Certificate Canvas Workspace"
      aria-keyshortcuts="Control+= Meta+= Control+- Meta+- Control+0 Meta+0"
      tabIndex={0}
      onKeyDown={handleZoomKeyDown}
      className="relative flex flex-1 flex-col min-w-0 overflow-hidden editor-workspace-grid focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-400"
    >
      {/* Top Canvas Sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] bg-[#111111]/95 px-3 py-2">
        <div className="flex items-center gap-2">
          <select
            value={canvasPreset}
            onChange={(e) => onChangePreset(e.target.value)}
            aria-label="Certificate paper dimensions"
            className="h-7 rounded-md border border-[#262626] bg-[#141414] px-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none"
          >
            {Object.values(CANVAS_PRESETS).map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
            <option value="custom">
              Custom ({dims.width} × {dims.height})
            </option>
          </select>

          <div className="flex items-center rounded-md border border-[#262626] bg-[#141414] p-0.5">
            <CanvasTooltip label="Select Tool">
              <button
                type="button"
                onClick={() => onSetTool("select")}
                aria-label="Select tool"
                className={`inline-flex h-6 w-6 items-center justify-center rounded cursor-pointer ${
                  !isPanMode
                    ? "bg-[#1A1A1A] text-[#818CF8]"
                    : "text-[#A3A3A3] hover:text-[#FAFAFA]"
                }`}
              >
                <MousePointer2 className="h-3.5 w-3.5" />
              </button>
            </CanvasTooltip>
            <CanvasTooltip label="Pan Workspace" shortcut="Space+Drag">
              <button
                type="button"
                onClick={() => onSetTool(activeTool === "pan" ? "select" : "pan")}
                aria-label="Pan workspace tool"
                className={`inline-flex h-6 w-6 items-center justify-center rounded cursor-pointer ${
                  isPanMode
                    ? "bg-[#1A1A1A] text-[#818CF8]"
                    : "text-[#A3A3A3] hover:text-[#FAFAFA]"
                }`}
              >
                <Hand className="h-3.5 w-3.5" />
              </button>
            </CanvasTooltip>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <CanvasTooltip label={showGrid ? "Hide Grid" : "Show Alignment Grid"}>
            <button
              type="button"
              onClick={onToggleGrid}
              aria-pressed={showGrid}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors cursor-pointer ${
                showGrid
                  ? "border-[#4F46E5] bg-[#4F46E5]/15 text-[#818CF8]"
                  : "border-[#262626] bg-[#141414] text-[#A3A3A3] hover:text-[#FAFAFA]"
              }`}
            >
              <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Grid</span>
            </button>
          </CanvasTooltip>

          <CanvasTooltip label={snapToGrid ? "Disable Snap to Grid" : "Snap to Grid (12px)"}>
            <button
              type="button"
              onClick={onToggleSnap}
              aria-pressed={snapToGrid}
              className={`inline-flex h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors cursor-pointer ${
                snapToGrid
                  ? "border-[#4F46E5] bg-[#4F46E5]/15 text-[#818CF8]"
                  : "border-[#262626] bg-[#141414] text-[#A3A3A3] hover:text-[#FAFAFA]"
              }`}
            >
              <Magnet className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Snap</span>
            </button>
          </CanvasTooltip>

          <div className="flex items-center rounded-md border border-[#262626] bg-[#141414]">
            <CanvasTooltip label="Zoom Out">
              <button
                type="button"
                onClick={onZoomOut}
                className="inline-flex h-7 w-7 items-center justify-center text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
            </CanvasTooltip>
            <CanvasTooltip label="Actual Size (100%)">
              <button
                type="button"
                onClick={onZoomActual}
                className="px-2 text-[11px] font-medium text-[#FAFAFA] hover:text-[#818CF8] tabular-nums cursor-pointer"
                aria-label="Reset zoom to 100%"
              >
                {Math.round(zoom * 100)}%
              </button>
            </CanvasTooltip>
            <CanvasTooltip label="Zoom In">
              <button
                type="button"
                onClick={onZoomIn}
                className="inline-flex h-7 w-7 items-center justify-center text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </CanvasTooltip>
          </div>

          <CanvasTooltip label="Fit Canvas to Screen">
            <button
              type="button"
              onClick={onFitToScreen}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#262626] bg-[#141414] px-2 text-xs font-medium text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
              aria-label="Fit to screen"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Fit</span>
            </button>
          </CanvasTooltip>
        </div>
      </div>

      {/* Centered Scrollable Dark Workspace Area */}
      <div
        ref={scrollContainerRef}
        className={`flex-1 overflow-auto p-8 sm:p-12 flex items-center justify-center panel-scroll select-none ${
          isPanMode ? "cursor-grab active:cursor-grabbing" : ""
        }`}
        onScroll={(e) => {
          if (!onScrollPositionChange) return;
          const target = e.currentTarget;
          const left = target.scrollLeft;
          const top = target.scrollTop;
          if (scrollTimerRef.current) {
            window.clearTimeout(scrollTimerRef.current);
          }
          scrollTimerRef.current = window.setTimeout(() => {
            onScrollPositionChange({ left, top });
          }, 150);
        }}
        onPointerDown={handleWorkspacePointerDown}
      >
        <div
          className="relative shrink-0"
          style={{
            width: `${Math.round(dims.width * zoom)}px`,
            height: `${Math.round(dims.height * zoom)}px`,
          }}
        >
          {/* LIGHT ONLY Certificate Artboard (#FFFFFF) */}
          <div
            ref={artboardRef}
            className="relative text-[#111827] border border-[#262626] shadow-2xl overflow-hidden"
            style={{
              backgroundColor: canvasBackground || "#FFFFFF",
              width: `${dims.width}px`,
              height: `${dims.height}px`,
              transform: `scale(${zoom})`,
              transformOrigin: "top left",
            }}
          >
            {elements
              .filter((el) => el.visible !== false)
              .map((element) => {
                const isSelected = selectedIds.includes(element.id);
                const isEditing = editingId === element.id;
                const canInlineEdit =
                  !element.locked &&
                  (element.type === "text" ||
                    element.type === "placeholder" ||
                    element.type === "signature");

                return (
                  <div
                    key={element.id}
                    onPointerDown={(e) => startDragElement(e, element)}
                    onDoubleClick={(e) => {
                      if (!canInlineEdit) return;
                      e.stopPropagation();
                      onStartInlineEdit(element.id);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      position: "absolute",
                      left: `${element.x}px`,
                      top: `${element.y}px`,
                      width: `${element.width}px`,
                      height: `${element.height}px`,
                      transform: element.rotation
                        ? `rotate(${element.rotation}deg)`
                        : undefined,
                      cursor: isPanMode
                        ? "grab"
                        : element.locked
                          ? "default"
                          : isEditing
                            ? "text"
                            : "move",
                    }}
                    className={`group ${
                      isSelected && !multiBounds
                        ? "outline-2 outline-[#4F46E5] outline-offset-1"
                        : isSelected && multiBounds
                          ? "outline-1 outline-[#818CF8] outline-offset-1"
                          : !element.locked
                            ? "hover:outline-1 hover:outline-[#818CF8] hover:outline-offset-1"
                            : ""
                    }`}
                  >
                    {isEditing ? (
                      <textarea
                        autoFocus
                        value={element.text || ""}
                        onChange={(e) =>
                          onBatchUpdateElements(
                            elements.map((el) =>
                              el.id === element.id
                                ? { ...el, text: e.target.value }
                                : el
                            ),
                            false
                          )
                        }
                        onBlur={() => onFinishInlineEdit(elements)}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === "Escape") {
                            onFinishInlineEdit(elements);
                          }
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        style={{
                          fontFamily: element.fontFamily,
                          fontSize: `${element.fontSize}px`,
                          fontWeight: element.fontWeight,
                          fontStyle: element.fontStyle || "normal",
                          textAlign: element.textAlign || "center",
                          lineHeight: element.lineHeight ?? 1.35,
                          letterSpacing: element.letterSpacing
                            ? `${element.letterSpacing}px`
                            : undefined,
                          color: element.color || "#111827",
                        }}
                        className="w-full h-full resize-none bg-white/95 px-1 outline-none ring-2 ring-[#4F46E5] rounded-xs select-text"
                      />
                    ) : (
                      <CertificateElementContent
                        element={element}
                        replacePlaceholders={false}
                        showPlaceholderBadge={showPlaceholderBadges}
                        activeRecord={activeRecord}
                        columnMappings={columnMappings}
                        headers={headers}
                        onClickUnresolved={onClickUnresolved}
                      />
                    )}

                    {/* Single-element 8 Resize Handles + Rotation Handle */}
                    {isSelected &&
                      singleSelected?.id === element.id &&
                      !isEditing && (
                        <>
                          {RESIZE_HANDLES.map((h) => (
                            <button
                              key={h.id}
                              type="button"
                              onPointerDown={(e) =>
                                startResize(e, h.id, element, [element])
                              }
                              aria-label={`Resize ${h.id}`}
                              style={{ cursor: h.cursor }}
                              className={`absolute ${h.posClass} h-2.5 w-2.5 rounded-xs border border-[#4F46E5] bg-white shadow-xs`}
                            />
                          ))}

                          {/* Rotation handle */}
                          <div className="absolute left-1/2 -top-7 -translate-x-1/2 flex flex-col items-center">
                            <button
                              type="button"
                              onPointerDown={(e) => startRotateElement(e, element)}
                              title="Drag to rotate (Hold Shift for 15° steps)"
                              aria-label="Rotate element"
                              className="flex h-5 w-5 items-center justify-center rounded-full border border-[#4F46E5] bg-white text-[#2563EB] shadow-xs cursor-grab active:cursor-grabbing"
                            >
                              <RotateCw className="h-2.5 w-2.5" />
                            </button>
                            <div className="h-2 w-px bg-[#4F46E5]" />
                          </div>
                        </>
                      )}
                  </div>
                );
              })}

            {/* Multi-selection Group Bounding Box & 8 Resize Handles */}
            {multiBounds && (
              <div
                style={{
                  position: "absolute",
                  left: `${multiBounds.x}px`,
                  top: `${multiBounds.y}px`,
                  width: `${multiBounds.width}px`,
                  height: `${multiBounds.height}px`,
                }}
                className="pointer-events-none outline-2 outline-dashed outline-[#4F46E5] outline-offset-2"
              >
                {RESIZE_HANDLES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onPointerDown={(e) =>
                      startResize(e, h.id, multiBounds, selectedUnlocked)
                    }
                    aria-label={`Resize selection ${h.id}`}
                    style={{ cursor: h.cursor }}
                    className={`pointer-events-auto absolute ${h.posClass} h-2.5 w-2.5 rounded-xs border border-white bg-[#4F46E5] shadow-xs`}
                  />
                ))}
              </div>
            )}

            {/* Marquee Selection Box */}
            {marquee && (
              <div
                className="pointer-events-none absolute border border-[#4F46E5] bg-[#4F46E5]/10"
                style={{
                  left: `${marquee.x}px`,
                  top: `${marquee.y}px`,
                  width: `${marquee.width}px`,
                  height: `${marquee.height}px`,
                }}
              />
            )}

            {/* Smart Alignment Guides */}
            {guides.map((guide, idx) =>
              guide.axis === "x" ? (
                <div
                  key={`gx-${idx}`}
                  className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#4F46E5]"
                  style={{ left: `${guide.pos}px` }}
                />
              ) : (
                <div
                  key={`gy-${idx}`}
                  className="pointer-events-none absolute left-0 right-0 h-px bg-[#4F46E5]"
                  style={{ top: `${guide.pos}px` }}
                />
              )
            )}

            {/* Optional Alignment Grid */}
            {showGrid && (
              <div
                className="pointer-events-none absolute inset-0 canvas-alignment-grid"
                aria-hidden="true"
              />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
