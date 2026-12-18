"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  Grid3x3,
  Image as ImageIcon,
  Maximize2,
  MousePointer2,
  PanelLeft,
  PanelRight,
  Redo2,
  RotateCcw,
  Save,
  Shapes,
  Sparkles,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Logo from "@/components/ui/Logo";
import Button from "@/components/ui/Button";
import Tooltip from "@/components/ui/Tooltip";
import { readImageFileSafely } from "@/lib/canvasGeometry";

const QUICK_SHAPES = [
  { key: "shape_rect", label: "Rectangle" },
  { key: "shape_rounded", label: "Rounded Box" },
  { key: "shape_circle", label: "Circle" },
  { key: "shape_ellipse", label: "Ellipse" },
  { key: "shape_line", label: "Straight Line" },
  { key: "shape_h_divider", label: "Horizontal Divider" },
  { key: "shape_v_divider", label: "Vertical Divider" },
];

export default function EditorToolbar({
  projectName,
  onProjectNameChange,
  activeTool,
  onSetTool,
  onAddQuickText,
  onAddQuickShape,
  onUploadImage,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  showGrid,
  onToggleGrid,
  onZoomIn,
  onZoomOut,
  onFitToScreen,
  onOpenPreview,
  onSave,
  justSaved,
  onResetWorkspace,
  onOpenExport,
  leftPanelOpen,
  rightPanelOpen,
  onToggleLeftPanel,
  onToggleRightPanel,
  aiAssistantOpen = false,
  onToggleAiAssistant,
}) {
  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const imageInputRef = useRef(null);
  const shapeMenuContainerRef = useRef(null);

  useEffect(() => {
    if (!shapeMenuOpen) return;
    const onPointerDown = (e) => {
      if (
        shapeMenuContainerRef.current &&
        !shapeMenuContainerRef.current.contains(e.target)
      ) {
        setShapeMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setShapeMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [shapeMenuOpen]);

  useEffect(() => {
    if (!uploadError) return;
    const timer = window.setTimeout(() => setUploadError(null), 4000);
    return () => window.clearTimeout(timer);
  }, [uploadError]);

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError(null);
    try {
      const result = await readImageFileSafely(file);
      onUploadImage(result);
    } catch (err) {
      setUploadError(err?.message || "Failed to load image.");
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[#262626] bg-[#111111] px-3 sm:px-4">
      <input
        ref={imageInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleImagePick}
        className="hidden"
      />

      {/* Left: Back, Logo, Project Name */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <Tooltip label="Back to Dashboard" position="bottom">
          <Link
            href="/"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#262626] bg-[#141414] text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] transition-colors"
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Tooltip>

        <div className="hidden sm:block">
          <Logo href="/" compact />
        </div>

        <div className="h-5 w-px bg-[#262626] hidden sm:block" aria-hidden="true" />

        <div className="min-w-0 flex items-center gap-2">
          <label htmlFor="editor-project-name" className="sr-only">
            Project name
          </label>
          <input
            id="editor-project-name"
            type="text"
            value={projectName}
            onChange={(e) => onProjectNameChange(e.target.value)}
            className="h-8 w-32 sm:w-44 md:w-56 truncate rounded-md border border-transparent bg-transparent px-2 text-sm font-semibold text-[#FAFAFA] hover:border-[#262626] focus:border-[#4F46E5] focus:bg-[#141414] focus:outline-none"
            placeholder="Untitled Certificate"
          />
        </div>
      </div>

      {/* Center: Tools, History & Zoom */}
      <div className="hidden md:flex items-center gap-1.5">
        {/* Creation & Selection Tools */}
        <div
          ref={shapeMenuContainerRef}
          className="relative flex items-center rounded-lg border border-[#262626] bg-[#141414] p-0.5"
        >
          <Tooltip label="Select Tool">
            <button
              type="button"
              onClick={() => onSetTool("select")}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
                activeTool === "select"
                  ? "bg-[#1A1A1A] text-[#818CF8]"
                  : "text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA]"
              }`}
              aria-label="Select tool"
            >
              <MousePointer2 className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <Tooltip label="Add Text">
            <button
              type="button"
              onClick={onAddQuickText}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
              aria-label="Add text element"
            >
              <Type className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <Tooltip label="Upload Image">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
              aria-label="Upload image"
            >
              <ImageIcon className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <Tooltip label="Insert Shape">
            <button
              type="button"
              onClick={() => setShapeMenuOpen((v) => !v)}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
                shapeMenuOpen
                  ? "bg-[#1A1A1A] text-[#818CF8]"
                  : "text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA]"
              }`}
              aria-label="Insert shape"
              aria-expanded={shapeMenuOpen}
            >
              <Shapes className="h-3.5 w-3.5" />
            </button>
          </Tooltip>

          {shapeMenuOpen && (
            <div
              className="absolute left-0 top-full mt-1.5 z-40 w-44 rounded-lg border border-[#262626] bg-[#141414] p-1 shadow-xl"
              onMouseLeave={() => setShapeMenuOpen(false)}
            >
              {QUICK_SHAPES.map((shape) => (
                <button
                  key={shape.key}
                  type="button"
                  onClick={() => {
                    onAddQuickShape(shape.key);
                    setShapeMenuOpen(false);
                  }}
                  className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs text-[#E5E5E5] hover:bg-[#1A1A1A] hover:text-[#818CF8] cursor-pointer"
                >
                  {shape.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* History */}
        <div className="flex items-center rounded-lg border border-[#262626] bg-[#141414] p-0.5">
          <Tooltip label="Undo" shortcut="Ctrl+Z">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              aria-label="Undo"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <Tooltip label="Redo" shortcut="Ctrl+Y">
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              aria-label="Redo"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>

        {/* Zoom & Grid */}
        <div className="hidden xl:flex items-center rounded-lg border border-[#262626] bg-[#141414] p-0.5">
          <Tooltip label="Zoom Out">
            <button
              type="button"
              onClick={onZoomOut}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <Tooltip label="Fit to Screen">
            <button
              type="button"
              onClick={onFitToScreen}
              className="h-7 px-2 text-xs font-medium text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] rounded-md tabular-nums cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
          </Tooltip>
          <Tooltip label="Zoom In">
            <button
              type="button"
              onClick={onZoomIn}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <Tooltip label="Toggle Grid">
            <button
              type="button"
              onClick={onToggleGrid}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
                showGrid
                  ? "bg-[#4F46E5]/15 text-[#818CF8]"
                  : "text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA]"
              }`}
              aria-label="Toggle grid"
            >
              <Grid3x3 className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
          <Tooltip label="Fit to Screen">
            <button
              type="button"
              onClick={onFitToScreen}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
              aria-label="Fit to screen"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Right: Panel toggles (mobile/tablet) + Preview, Save, Export */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="flex items-center gap-1 lg:hidden">
          <Tooltip label="Toggle Properties Panel">
            <button
              type="button"
              onClick={onToggleLeftPanel}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs cursor-pointer ${
                leftPanelOpen
                  ? "border-[#4F46E5] bg-[#4F46E5]/15 text-[#818CF8]"
                  : "border-[#262626] bg-[#141414] text-[#A3A3A3] hover:text-[#FAFAFA]"
              }`}
              aria-label="Toggle Properties panel"
            >
              <PanelLeft className="h-4 w-4" />
            </button>
          </Tooltip>
          <Tooltip label="Toggle Data, Components & Layers">
            <button
              type="button"
              onClick={onToggleRightPanel}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-md border text-xs cursor-pointer ${
                rightPanelOpen
                  ? "border-[#4F46E5] bg-[#4F46E5]/15 text-[#818CF8]"
                  : "border-[#262626] bg-[#141414] text-[#A3A3A3] hover:text-[#FAFAFA]"
              }`}
              aria-label="Toggle Data, Components and Layers panel"
            >
              <PanelRight className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>

        <Tooltip label="AI Design Assistant">
          <Button
            variant={aiAssistantOpen ? "primary" : "secondary"}
            size="sm"
            onClick={onToggleAiAssistant}
            aria-label="AI Design Assistant"
            aria-pressed={aiAssistantOpen}
            className={
              aiAssistantOpen
                ? ""
                : "border-[#4F46E5]/40 text-[#E0E7FF] hover:border-[#4F46E5]"
            }
          >
            <Sparkles
              className={`h-3.5 w-3.5 ${
                aiAssistantOpen ? "text-white" : "text-[#818CF8]"
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">AI Design Assistant</span>
          </Button>
        </Tooltip>

        <Tooltip label="Preview Certificate">
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenPreview}
            aria-label="Preview Certificate"
          >
            <Eye className="h-3.5 w-3.5 text-[#A3A3A3]" aria-hidden="true" />
            <span className="hidden sm:inline">Preview</span>
          </Button>
        </Tooltip>

        <Tooltip label="Save Project" shortcut="Ctrl+S">
          <Button
            variant="secondary"
            size="sm"
            onClick={onSave}
            aria-label="Save project"
          >
            {justSaved ? (
              <Check className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5 text-[#A3A3A3]" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {justSaved ? "Saved" : "Save"}
            </span>
          </Button>
        </Tooltip>

        {onResetWorkspace && (
          <Tooltip label="Start Fresh / Reset Draft">
            <Button
              variant="secondary"
              size="icon-sm"
              onClick={onResetWorkspace}
              aria-label="Start fresh project"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#A3A3A3]" aria-hidden="true" />
            </Button>
          </Tooltip>
        )}

        <Tooltip label="Export Options">
          <Button
            variant="primary"
            size="sm"
            onClick={onOpenExport}
            aria-label="Export Certificate"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </Tooltip>
      </div>

      {uploadError && (
        <div
          role="alert"
          className="absolute right-4 top-full mt-1.5 z-40 flex items-center gap-2 rounded-lg border border-[#EF4444]/40 bg-[#141414] px-3 py-1.5 text-xs text-[#FCA5A5] shadow-xl"
        >
          <span>{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            className="text-[#A3A3A3] hover:text-[#FAFAFA] cursor-pointer"
            aria-label="Dismiss upload error"
          >
            ×
          </button>
        </div>
      )}
    </header>
  );
}
