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
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { readImageFileSafely } from "@/lib/canvasGeometry";

function ActionTooltip({ label, shortcut, position = "bottom", children }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={position}>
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
  const [uploadError, setUploadError] = useState(null);
  const imageInputRef = useRef(null);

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
    <div className="sticky top-0 z-30 border-b border-[#262626] bg-[#111111]">
      <header className="flex h-14 items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-4">
      <input
        ref={imageInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleImagePick}
        className="hidden"
      />

      {/* Left: Back, Logo, Project Name */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
        <ActionTooltip label="Back to Dashboard" position="bottom">
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "outline", size: "icon-sm" })}
            aria-label="Back to Dashboard"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </ActionTooltip>

        <div className="hidden sm:block shrink-0">
          <Logo href="/" compact />
        </div>

        <Separator orientation="vertical" className="h-5 hidden sm:block" />

        <div className="min-w-0 flex items-center gap-2">
          <label htmlFor="editor-project-name" className="sr-only">
            Project name
          </label>
          <Input
            id="editor-project-name"
            type="text"
            value={projectName}
            onChange={(e) => onProjectNameChange(e.target.value)}
            className="h-8 w-20 sm:w-44 md:w-56 truncate border-transparent bg-transparent px-1.5 sm:px-2 text-xs sm:text-sm font-semibold hover:border-border focus-visible:border-ring focus-visible:bg-card"
            placeholder="Untitled Certificate"
          />
        </div>
      </div>

      {/* Center: Tools, History & Zoom */}
      <div className="hidden md:flex items-center gap-1.5">
        {/* Creation & Selection Tools */}
        <div className="relative flex items-center rounded-lg border border-border bg-card p-0.5">
          <ActionTooltip label="Select Tool">
            <button
              type="button"
              onClick={() => onSetTool("select")}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
                activeTool === "select"
                  ? "bg-secondary text-[#818CF8]"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
              aria-label="Select tool"
            >
              <MousePointer2 className="h-3.5 w-3.5" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Add Text">
            <button
              type="button"
              onClick={onAddQuickText}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              aria-label="Add text element"
            >
              <Type className="h-3.5 w-3.5" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Upload Image">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              aria-label="Upload image"
            >
              <ImageIcon className="h-3.5 w-3.5" />
            </button>
          </ActionTooltip>
          <DropdownMenu>
            <ActionTooltip label="Insert Shape">
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                    aria-label="Insert shape"
                  />
                }
              >
                <Shapes className="h-3.5 w-3.5" />
              </DropdownMenuTrigger>
            </ActionTooltip>
            <DropdownMenuContent align="start" className="w-44">
              {QUICK_SHAPES.map((shape) => (
                <DropdownMenuItem
                  key={shape.key}
                  onClick={() => onAddQuickShape(shape.key)}
                >
                  {shape.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* History */}
        <div className="flex items-center rounded-lg border border-border bg-card p-0.5">
          <ActionTooltip label="Undo" shortcut="Ctrl+Z">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              aria-label="Undo"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Redo" shortcut="Ctrl+Y">
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              aria-label="Redo"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </ActionTooltip>
        </div>

        {/* Zoom & Grid */}
        <div className="hidden xl:flex items-center rounded-lg border border-border bg-card p-0.5">
          <ActionTooltip label="Zoom Out">
            <button
              type="button"
              onClick={onZoomOut}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Fit to Screen">
            <button
              type="button"
              onClick={onFitToScreen}
              className="h-7 px-2 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground rounded-md tabular-nums cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
          </ActionTooltip>
          <ActionTooltip label="Zoom In">
            <button
              type="button"
              onClick={onZoomIn}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Toggle Grid">
            <button
              type="button"
              onClick={onToggleGrid}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-md cursor-pointer ${
                showGrid
                  ? "bg-primary/15 text-[#818CF8]"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
              aria-label="Toggle grid"
            >
              <Grid3x3 className="h-3.5 w-3.5" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Fit to Screen">
            <button
              type="button"
              onClick={onFitToScreen}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              aria-label="Fit to screen"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </ActionTooltip>
        </div>
      </div>

      {/* Right: Panel toggles (mobile/tablet) + Preview, Save, Export */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        <div className="flex items-center gap-1 lg:hidden">
          <ActionTooltip label="Toggle Properties Panel">
            <button
              type="button"
              onClick={onToggleLeftPanel}
              className={`inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md border text-xs cursor-pointer ${
                leftPanelOpen
                  ? "border-primary bg-primary/15 text-[#818CF8]"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
              aria-label="Toggle Properties panel"
            >
              <PanelLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Toggle Data, Components & Layers">
            <button
              type="button"
              onClick={onToggleRightPanel}
              className={`inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-md border text-xs cursor-pointer ${
                rightPanelOpen
                  ? "border-primary bg-primary/15 text-[#818CF8]"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
              aria-label="Toggle Data, Components and Layers panel"
            >
              <PanelRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </ActionTooltip>
        </div>

        <ActionTooltip label="AI Design Assistant">
          <Button
            variant={aiAssistantOpen ? "default" : "secondary"}
            size="sm"
            onClick={onToggleAiAssistant}
            aria-label="AI Design Assistant"
            aria-pressed={aiAssistantOpen}
            className={`px-2 sm:px-2.5 ${
              aiAssistantOpen
                ? ""
                : "border-[#4F46E5]/40 text-[#E0E7FF] hover:border-[#4F46E5]"
            }`}
          >
            <Sparkles
              className={`h-3.5 w-3.5 ${
                aiAssistantOpen ? "text-white" : "text-[#818CF8]"
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">AI Design Assistant</span>
          </Button>
        </ActionTooltip>

        <ActionTooltip label="Preview Certificate">
          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenPreview}
            aria-label="Preview Certificate"
          >
            <Eye className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span className="hidden sm:inline">Preview</span>
          </Button>
        </ActionTooltip>

        <ActionTooltip label="Save Project" shortcut="Ctrl+S">
          <Button
            variant="secondary"
            size="sm"
            onClick={onSave}
            aria-label="Save project"
          >
            {justSaved ? (
              <Check className="h-3.5 w-3.5 text-[#818CF8]" aria-hidden="true" />
            ) : (
              <Save className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {justSaved ? "Saved" : "Save"}
            </span>
          </Button>
        </ActionTooltip>

        {onResetWorkspace && (
          <ActionTooltip label="Start Fresh / Reset Draft">
            <Button
              variant="secondary"
              size="icon-sm"
              className="hidden sm:inline-flex"
              onClick={onResetWorkspace}
              aria-label="Start fresh project"
            >
              <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </Button>
          </ActionTooltip>
        )}

        <ActionTooltip label="Export Options">
          <Button
            variant="default"
            size="sm"
            onClick={onOpenExport}
            aria-label="Export Certificate"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </ActionTooltip>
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

      {/* Mobile Secondary Tool Strip (< md) */}
      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto border-t border-[#262626] px-2.5 py-1.5">
        <div className="flex items-center rounded-md border border-border bg-card p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => onSetTool("select")}
            className={`inline-flex h-7 w-7 items-center justify-center rounded cursor-pointer ${
              activeTool === "select"
                ? "bg-secondary text-[#818CF8]"
                : "text-muted-foreground hover:text-foreground"
            }`}
            aria-label="Select tool"
          >
            <MousePointer2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onAddQuickText}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Add text element"
          >
            <Type className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Upload image"
          >
            <ImageIcon className="h-3.5 w-3.5" />
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Insert shape"
                />
              }
            >
              <Shapes className="h-3.5 w-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              {QUICK_SHAPES.map((shape) => (
                <DropdownMenuItem
                  key={shape.key}
                  onClick={() => onAddQuickShape(shape.key)}
                >
                  {shape.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center rounded-md border border-border bg-card p-0.5 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer"
            aria-label="Undo"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer"
            aria-label="Redo"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center rounded-md border border-border bg-card p-0.5 shrink-0">
          <button
            type="button"
            onClick={onToggleGrid}
            className={`inline-flex h-7 w-7 items-center justify-center rounded cursor-pointer ${
              showGrid
                ? "bg-secondary text-[#818CF8]"
                : "text-muted-foreground hover:text-foreground"
            }`}
            aria-label="Toggle alignment grid"
          >
            <Grid3x3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="px-1.5 text-[11px] font-mono text-muted-foreground tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={onZoomIn}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onFitToScreen}
            className="inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:text-foreground cursor-pointer"
            aria-label="Fit to screen"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
