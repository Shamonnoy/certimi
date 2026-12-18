"use client";
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import {
  AlertCircle,
  Check,
  Columns2,
  History,
  ImagePlus,
  Layers,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CertificateElementContent } from "@/components/templates/CertificatePreview";
import {
  AI_PROMPT_SUGGESTIONS,
  MAX_PROMPT_LENGTH,
  prepareImageBlobForAi,
  sanitizeElementsForAiContext,
  validateEditPrompt,
  validateImagePayload,
} from "@/lib/ai/imageProcessing";

const SOURCE_MODES = [
  {
    id: "design-only",
    label: "Design Layers",
    description: "Background & borders only (keeps text & logos editable)",
  },
  {
    id: "full-snapshot",
    label: "Full Canvas",
    description: "Entire certificate as visual reference",
  },
  {
    id: "upload",
    label: "Reference Image",
    description: "Upload PNG or JPEG",
  },
];

export default function AiDesignAssistantPanel({
  open,
  onClose,
  elements,
  canvasDimensions,
  canvasBackground,
  activeRecord,
  columnMappings,
  headers,
  onApplyDesign,
  onDiscardApplied,
  hasAppliedAiDesign,
  width,
}) {
  const [sourceMode, setSourceMode] = useState("full-snapshot");
  const [aiProvider, setAiProvider] = useState("gemini-live");
  const [prompt, setPrompt] = useState("");
  const [uploadedRef, setUploadedRef] = useState(null); // { dataUrl, name, width, height }
  const [beforeDataUrl, setBeforeDataUrl] = useState(null);
  const [afterRenderDraft, setAfterRenderDraft] = useState(null); // { elements, canvasBackground }
  const [generatedResult, setGeneratedResult] = useState(null); // { kind, imageDataUrl, elements, canvasBackground, summary, prompt, width, height, createdAt }
  const [compareMode, setCompareMode] = useState("split"); // "split" | "side-by-side"
  const [splitPercent, setSplitPercent] = useState(50);
  const [isGenerating, setIsGenerating] = useState(false);
  const [justApplied, setJustApplied] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState(null);
  const [sessionHistory, setSessionHistory] = useState([]);

  const captureSurfaceRef = useRef(null);
  const afterCaptureSurfaceRef = useRef(null);
  const fileInputRef = useRef(null);

  const dims = useMemo(
    () => canvasDimensions || { width: 842, height: 595 },
    [canvasDimensions]
  );

  const preservedStats = useMemo(() => {
    const list = Array.isArray(elements) ? elements : [];
    const textCount = list.filter(
      (el) => el.visible !== false && (el.type === "text" || el.type === "placeholder")
    ).length;
    const placeholderCount = list.filter(
      (el) =>
        el.visible !== false &&
        typeof el.text === "string" &&
        /\{\{[^}]+\}\}/.test(el.text)
    ).length;
    const assetCount = list.filter(
      (el) => el.visible !== false && el.type === "image"
    ).length;
    return { textCount, placeholderCount, assetCount };
  }, [elements]);

  const captureElements = useMemo(() => {
    const list = (Array.isArray(elements) ? elements : []).filter(
      (el) => el.visible !== false
    );
    if (sourceMode === "full-snapshot") {
      return list;
    }
    // Design-only mode: include background and decorative shapes, exclude text/placeholders/logos
    return list.filter(
      (el) => el.type === "background" || el.type === "shape"
    );
  }, [elements, sourceMode]);

  // Capture a clean high-res snapshot of the certificate layers
  const captureCurrentDesign = useCallback(async () => {
    if (sourceMode === "upload") {
      if (!uploadedRef?.dataUrl) {
        throw new Error("Please upload a PNG or JPEG reference image first.");
      }
      return prepareImageBlobForAi(uploadedRef.dataUrl, {
        targetWidth: dims.width,
        targetHeight: dims.height,
        maxSide: 1408,
        mimeType: "image/png",
      });
    }

    const node = captureSurfaceRef.current;
    if (!node) {
      throw new Error("Certificate capture surface is not ready.");
    }

    if (typeof document !== "undefined" && document.fonts?.ready) {
      await document.fonts.ready;
    }

    const rawPngUrl = await toPng(node, {
      width: dims.width,
      height: dims.height,
      pixelRatio: 2,
      backgroundColor: canvasBackground || "#FFFFFF",
      cacheBust: true,
    });

    return prepareImageBlobForAi(rawPngUrl, {
      targetWidth: dims.width,
      targetHeight: dims.height,
      maxSide: 1408,
      mimeType: "image/png",
    });
  }, [sourceMode, uploadedRef, dims.width, dims.height, canvasBackground]);

  // Refresh the "Before" thumbnail when the panel opens or source mode changes
  useEffect(() => {
    if (!open || sourceMode === "upload") return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const prepared = await captureCurrentDesign();
        if (!cancelled) {
          setBeforeDataUrl(prepared.dataUrl);
        }
      } catch {
        // Ignore background preview errors until user explicitly generates
      }
    }, 80);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, sourceMode, uploadedRef, captureCurrentDesign]);

  const handleUploadReference = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);

    const check = validateImagePayload(file);
    if (!check.valid) {
      setError(check.error);
      return;
    }

    try {
      const prepared = await prepareImageBlobForAi(file, {
        targetWidth: dims.width,
        targetHeight: dims.height,
        maxSide: 1408,
        mimeType: check.mimeType,
      });
      setUploadedRef({
        dataUrl: prepared.dataUrl,
        name: file.name,
        width: prepared.width,
        height: prepared.height,
      });
      setBeforeDataUrl(prepared.dataUrl);
      setSourceMode("upload");
    } catch (err) {
      setError(err?.message || "Failed to process uploaded reference image.");
    }
  };

  const handleGenerate = async (overridePrompt) => {
    const activePrompt = typeof overridePrompt === "string" ? overridePrompt : prompt;
    const promptCheck = validateEditPrompt(activePrompt);
    if (!promptCheck.valid) {
      setError(promptCheck.error);
      return;
    }

    setError(null);
    setIsGenerating(true);
    setStatusMessage("Preparing certificate layers...");

    try {
      const prepared = await captureCurrentDesign();
      setBeforeDataUrl(prepared.dataUrl);

    const payloadBlob =
      aiProvider === "gemini-live"
        ? (
            await prepareImageBlobForAi(prepared.dataUrl, {
              targetWidth: dims.width,
              targetHeight: dims.height,
              maxSide: 800,
              mimeType: "image/jpeg",
              quality: 0.85,
            })
          ).blob
        : prepared.blob;

      setStatusMessage(
        aiProvider === "gemini-live"
          ? "Designing editable certificate with Gemini..."
          : aiProvider === "gemini-image"
            ? "Editing image with Google Gemini..."
            : "Editing design on Qwen/Qwen-Image-Edit (ZeroGPU)..."
      );
      const formData = new FormData();
      formData.append(
        "image",
        payloadBlob,
        aiProvider === "gemini-live" ? "certificate-source.jpg" : "certificate-source.png"
      );
      formData.append("prompt", promptCheck.prompt);
      formData.append("provider", aiProvider);
      formData.append("isReferenceUpload", String(sourceMode === "upload"));
      formData.append("canvasBackground", canvasBackground || "#FFFFFF");
      formData.append(
        "elements",
        JSON.stringify(sanitizeElementsForAiContext(elements))
      );
      formData.append("width", String(dims.width));
      formData.append("height", String(dims.height));

      const response = await fetch("/api/ai/edit-image", {
        method: "POST",
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          data?.error || `AI generation failed (status ${response.status}).`
        );
      }

      let afterImageDataUrl = data?.imageDataUrl || null;
      if (data?.kind === "structured" && Array.isArray(data?.elements)) {
        setAfterRenderDraft({
          elements: data.elements,
          canvasBackground: data.canvasBackground || "#FFFFFF",
        });
        await new Promise((r) => window.requestAnimationFrame(() => r()));
        await new Promise((r) => window.setTimeout(r, 60));
        if (afterCaptureSurfaceRef.current) {
          afterImageDataUrl = await toPng(afterCaptureSurfaceRef.current, {
            width: dims.width,
            height: dims.height,
            pixelRatio: 2,
            backgroundColor: data.canvasBackground || "#FFFFFF",
            cacheBust: true,
          });
        }
      }

      if (!afterImageDataUrl) {
        throw new Error("No preview was returned by the AI assistant.");
      }

      const entry = {
        id: `ai-ver-${Date.now().toString(36)}`,
        kind: data?.kind || "image",
        prompt: promptCheck.prompt,
        summary: data?.summary || "",
        imageDataUrl: afterImageDataUrl,
        elements: data?.elements || null,
        canvasBackground: data?.canvasBackground || null,
        beforeDataUrl: prepared.dataUrl,
        width: data.width || prepared.width,
        height: data.height || prepared.height,
        createdAt: Date.now(),
      };

      setGeneratedResult(entry);
      setJustApplied(false);
      setSessionHistory((prev) => [entry, ...prev].slice(0, 12));
      setSplitPercent(50);
      setStatusMessage("");
    } catch (err) {
      setError(
        err?.message || "Failed to generate AI certificate design. Please try again."
      );
      setStatusMessage("");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApply = () => {
    if (!generatedResult) return;
    if (generatedResult.kind === "structured" && generatedResult.elements) {
      onApplyDesign({
        kind: "structured",
        elements: generatedResult.elements,
        canvasBackground: generatedResult.canvasBackground,
        prompt: generatedResult.prompt,
      });
    } else if (generatedResult.imageDataUrl) {
      onApplyDesign({
        kind: "image",
        imageDataUrl: generatedResult.imageDataUrl,
        prompt: generatedResult.prompt,
      });
    }
    setJustApplied(true);
    window.setTimeout(() => setJustApplied(false), 2500);
  };

  const handleDiscard = () => {
    setGeneratedResult(null);
    setError(null);
    if (hasAppliedAiDesign && onDiscardApplied) {
      onDiscardApplied();
    }
  };

  const activeBeforeDataUrl =
    sourceMode === "upload" ? uploadedRef?.dataUrl || null : beforeDataUrl;

  if (!open) return null;

  return (
    <>
      {/* Hidden offscreen render surface for capturing clean design layers */}
      <div
        aria-hidden="true"
        className="fixed left-[-99999px] top-0 pointer-events-none select-none overflow-hidden"
        style={{ width: `${dims.width}px`, height: `${dims.height}px` }}
      >
        <div
          ref={captureSurfaceRef}
          style={{
            position: "relative",
            width: `${dims.width}px`,
            height: `${dims.height}px`,
            backgroundColor: canvasBackground || "#FFFFFF",
            overflow: "hidden",
          }}
        >
          {captureElements.map((el) => (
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
                replacePlaceholders={sourceMode === "full-snapshot"}
                hideValidationBadges
                activeRecord={activeRecord}
                columnMappings={columnMappings}
                headers={headers}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Hidden offscreen render surface for capturing AI-generated structured design */}
      {afterRenderDraft && (
        <div
          aria-hidden="true"
          className="fixed left-[-99999px] top-0 pointer-events-none select-none overflow-hidden"
          style={{ width: `${dims.width}px`, height: `${dims.height}px` }}
        >
          <div
            ref={afterCaptureSurfaceRef}
            style={{
              position: "relative",
              width: `${dims.width}px`,
              height: `${dims.height}px`,
              backgroundColor: afterRenderDraft.canvasBackground || "#FFFFFF",
              overflow: "hidden",
            }}
          >
            {afterRenderDraft.elements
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
                    replacePlaceholders
                    hideValidationBadges
                    activeRecord={activeRecord}
                    columnMappings={columnMappings}
                    headers={headers}
                  />
                </div>
              ))}
          </div>
        </div>
      )}

      {/* AI Design Assistant Side Panel */}
      <aside
        aria-label="AI Design Assistant"
        style={{ "--ai-panel-width": width ? `${width}px` : "400px" }}
        className="flex h-full w-full sm:w-[400px] lg:w-[var(--ai-panel-width)] flex-col border-l border-[#262626] bg-[#111111] text-[#FAFAFA] shrink-0 z-20"
      >
        {/* Header */}
        <div className="flex h-12 items-center justify-between border-b border-[#262626] bg-[#141414] px-4 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#4F46E5]/20 text-[#818CF8]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xs font-semibold tracking-wide text-[#FAFAFA] truncate">
                AI Design Assistant
              </h2>
              <p className="text-[10px] text-[#A3A3A3] truncate">
                Google Gemini · Live Editable Certificate Designer
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] cursor-pointer"
            aria-label="Close AI Design Assistant"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto panel-scroll p-4 space-y-5">
          {/* Layer Preservation Notice */}
          <div className="rounded-lg border border-[#4F46E5]/30 bg-[#4F46E5]/10 px-3 py-2.5 text-[11px] text-[#E0E7FF]">
            <div className="flex items-center gap-1.5 font-medium text-[#A5B4FC] mb-1">
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>Editable Content Preserved</span>
            </div>
            <p className="text-[#C7D2FE]/90 leading-relaxed">
              AI edits apply to the background design layer.{" "}
              <span className="font-medium text-white">
                {preservedStats.textCount} text/placeholder
              </span>{" "}
              and{" "}
              <span className="font-medium text-white">
                {preservedStats.assetCount} logo/seal
              </span>{" "}
              layers remain independently editable on top.
            </p>
          </div>

          {/* AI Engine Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="ai-engine-select"
              className="text-[11px] font-semibold uppercase tracking-wider text-[#A3A3A3]"
            >
              AI Engine
            </label>
            <select
              id="ai-engine-select"
              value={aiProvider}
              onChange={(e) => {
                setAiProvider(e.target.value);
                setError(null);
              }}
              className="w-full rounded-lg border border-[#262626] bg-[#141414] px-2.5 py-2 text-xs text-[#FAFAFA] focus:border-[#4F46E5] focus:outline-none cursor-pointer"
            >
              <option value="gemini-live">
                Gemini Live Designer (Editable · Free)
              </option>
              <option value="gemini-image">
                Gemini 2.5 Flash Image (Requires Billing Quota)
              </option>
              <option value="qwen-zerogpu">
                Qwen Image Edit (HF ZeroGPU Daily Quota)
              </option>
            </select>
          </div>

          {/* Source Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A3A3A3]">
                Input Source
              </span>
              <span className="text-[10px] text-[#737373] tabular-nums">
                {dims.width > dims.height ? "Landscape" : "Portrait"} · {dims.width}×{dims.height}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {SOURCE_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    setSourceMode(mode.id);
                    setError(null);
                  }}
                  className={`rounded-lg border px-2 py-2 text-left transition-colors cursor-pointer ${
                    sourceMode === mode.id
                      ? "border-[#4F46E5] bg-[#4F46E5]/15 text-[#FAFAFA]"
                      : "border-[#262626] bg-[#141414] text-[#A3A3A3] hover:border-[#3A3A3A] hover:text-[#FAFAFA]"
                  }`}
                >
                  <div className="text-[11px] font-medium truncate">{mode.label}</div>
                </button>
              ))}
            </div>

            {/* Reference image upload control */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              onChange={handleUploadReference}
              className="hidden"
            />
            {sourceMode === "upload" ? (
              <div className="rounded-lg border border-dashed border-[#333333] bg-[#141414] p-3 text-center">
                {uploadedRef ? (
                  <div className="flex items-center justify-between gap-2 text-left">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={uploadedRef.dataUrl}
                        alt="Uploaded reference"
                        className="h-10 w-14 rounded border border-[#262626] object-cover bg-white shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#FAFAFA] truncate">
                          {uploadedRef.name}
                        </p>
                        <p className="text-[10px] text-[#A3A3A3]">
                          {uploadedRef.width}×{uploadedRef.height}px
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Replace
                    </Button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center gap-1.5 py-2 text-xs text-[#A3A3A3] hover:text-[#FAFAFA] cursor-pointer"
                  >
                    <Upload className="h-4 w-4 text-[#818CF8]" />
                    <span>Upload PNG or JPEG reference image</span>
                    <span className="text-[10px] text-[#737373]">Max 10 MB · Auto-fit to {dims.width}×{dims.height}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-lg border border-[#262626] bg-[#141414] px-2.5 py-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {activeBeforeDataUrl ? (
                    <img
                      src={activeBeforeDataUrl}
                      alt="Current source preview"
                      className="h-9 w-12 rounded border border-[#262626] object-cover bg-white shrink-0"
                    />
                  ) : (
                    <div className="h-9 w-12 rounded border border-[#262626] bg-[#1A1A1A] shrink-0" />
                  )}
                  <p className="text-[11px] text-[#A3A3A3] leading-snug">
                    {SOURCE_MODES.find((m) => m.id === sourceMode)?.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-md border border-[#262626] bg-[#1A1A1A] px-2 py-1 text-[10px] text-[#D4D4D4] hover:border-[#4F46E5] hover:text-white shrink-0 cursor-pointer"
                  title="Upload reference image"
                >
                  <ImagePlus className="h-3 w-3" />
                  <span>Upload</span>
                </button>
              </div>
            )}
          </div>

          {/* Prompt Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="ai-design-prompt"
                className="text-[11px] font-semibold uppercase tracking-wider text-[#A3A3A3]"
              >
                Editing Instruction
              </label>
              <span className="text-[10px] text-[#737373] tabular-nums">
                {prompt.length}/{MAX_PROMPT_LENGTH}
              </span>
            </div>

            <textarea
              id="ai-design-prompt"
              rows={3}
              value={prompt}
              maxLength={MAX_PROMPT_LENGTH}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !isGenerating) {
                  e.preventDefault();
                  handleGenerate();
                }
              }}
              placeholder="Describe how you want to transform the certificate design (e.g., Apply a navy blue and gold luxury theme with ornate borders)..."
              className="w-full resize-none rounded-lg border border-[#262626] bg-[#141414] px-3 py-2.5 text-xs text-[#FAFAFA] placeholder:text-[#737373] focus:border-[#4F46E5] focus:outline-none"
            />

            {/* Prompt Suggestions */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-medium text-[#737373]">
                Try an example prompt:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {AI_PROMPT_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setPrompt(suggestion)}
                    className="rounded-md border border-[#262626] bg-[#141414] px-2 py-1 text-left text-[11px] text-[#D4D4D4] hover:border-[#4F46E5]/60 hover:bg-[#1A1A1A] hover:text-white transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Generate Button + Status */}
          <div className="space-y-2">
            <Button
              variant="default"
              size="md"
              className="w-full justify-center"
              disabled={isGenerating || prompt.trim().length < 3}
              onClick={() => handleGenerate()}
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating Design...</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  <span>Generate Design</span>
                </>
              )}
            </Button>

            {isGenerating && statusMessage && (
              <div className="flex items-center gap-2 rounded-lg border border-[#262626] bg-[#141414] px-3 py-2 text-xs text-[#A5B4FC]">
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2.5 text-xs text-[#FCA5A5]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#EF4444]" />
                <span className="flex-1 leading-relaxed">{error}</span>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="text-[#FCA5A5] hover:text-white cursor-pointer"
                  aria-label="Dismiss AI error"
                >
                  ×
                </button>
              </div>
            )}
          </div>

          {/* Before & After Comparison */}
          {generatedResult && (
            <div className="space-y-3 rounded-xl border border-[#262626] bg-[#141414] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A3A3A3]">
                  Before & After
                </span>
                <div className="flex items-center gap-1 rounded-md border border-[#262626] bg-[#111111] p-0.5">
                  <button
                    type="button"
                    onClick={() => setCompareMode("split")}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                      compareMode === "split"
                        ? "bg-[#4F46E5] text-white"
                        : "text-[#A3A3A3] hover:text-white"
                    }`}
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    <span>Slider</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareMode("side-by-side")}
                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-medium cursor-pointer ${
                      compareMode === "side-by-side"
                        ? "bg-[#4F46E5] text-white"
                        : "text-[#A3A3A3] hover:text-white"
                    }`}
                  >
                    <Columns2 className="h-3 w-3" />
                    <span>Side by Side</span>
                  </button>
                </div>
              </div>

              {compareMode === "split" ? (
                <div className="space-y-2">
                  <div
                    className="relative w-full overflow-hidden rounded-lg border border-[#262626] bg-white select-none"
                    style={{
                      aspectRatio: `${dims.width} / ${dims.height}`,
                    }}
                  >
                    {/* After image (full) */}
                    <img
                      src={generatedResult.imageDataUrl}
                      alt="AI generated certificate design"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    {/* Before image (clipped) */}
                    {generatedResult.beforeDataUrl && (
                      <div
                        className="absolute inset-0 overflow-hidden"
                        style={{
                          clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
                        }}
                      >
                        <img
                          src={generatedResult.beforeDataUrl}
                          alt="Original certificate design"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    {/* Divider line */}
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.65)]"
                      style={{ left: `${splitPercent}%` }}
                    />
                    <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      Before
                    </span>
                    <span className="pointer-events-none absolute right-2 top-2 rounded bg-[#4F46E5]/90 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      After (AI)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    aria-label="Before and after comparison slider"
                    className="w-full accent-[#4F46E5] cursor-pointer"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <div
                      className="overflow-hidden rounded-md border border-[#262626] bg-white"
                      style={{ aspectRatio: `${dims.width} / ${dims.height}` }}
                    >
                      {generatedResult.beforeDataUrl && (
                        <img
                          src={generatedResult.beforeDataUrl}
                          alt="Before AI edit"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <p className="text-center text-[10px] text-[#A3A3A3]">Before</p>
                  </div>
                  <div className="space-y-1">
                    <div
                      className="overflow-hidden rounded-md border border-[#4F46E5]/60 bg-white"
                      style={{ aspectRatio: `${dims.width} / ${dims.height}` }}
                    >
                      <img
                        src={generatedResult.imageDataUrl}
                        alt="After AI edit"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="text-center text-[10px] text-[#818CF8]">After (AI)</p>
                  </div>
                </div>
              )}

              {generatedResult.summary && (
                <p className="text-[11px] text-[#D4D4D4] leading-relaxed">
                  {generatedResult.summary}
                </p>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  variant="default"
                  size="sm"
                  className="col-span-2 justify-center"
                  onClick={handleApply}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{justApplied ? "Applied to Canvas!" : "Apply Design"}</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="justify-center"
                  disabled={isGenerating}
                  onClick={() => handleGenerate(generatedResult.prompt)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Regenerate</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="justify-center text-[#FCA5A5] hover:text-[#FCA5A5]"
                  onClick={handleDiscard}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Discard Changes</span>
                </Button>
              </div>
            </div>
          )}

          {/* Session Prompt History */}
          {sessionHistory.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A3A3A3]">
                  <History className="h-3.5 w-3.5" />
                  <span>Session Versions ({sessionHistory.length})</span>
                </span>
                {hasAppliedAiDesign && onDiscardApplied && (
                  <button
                    type="button"
                    onClick={onDiscardApplied}
                    className="text-[10px] text-[#FCA5A5] hover:underline cursor-pointer"
                  >
                    Revert Applied AI
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                {sessionHistory.map((item) => {
                  const isActive = generatedResult?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setGeneratedResult(item);
                        setPrompt(item.prompt);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                        isActive
                          ? "border-[#4F46E5] bg-[#4F46E5]/10"
                          : "border-[#262626] bg-[#141414] hover:border-[#3A3A3A]"
                      }`}
                    >
                      <img
                        src={item.imageDataUrl}
                        alt="Generated version thumbnail"
                        className="h-9 w-12 rounded border border-[#262626] object-cover bg-white shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-medium text-[#FAFAFA] line-clamp-2">
                          {item.prompt}
                        </p>
                        <p className="text-[10px] text-[#737373] mt-0.5">
                          {new Date(item.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
