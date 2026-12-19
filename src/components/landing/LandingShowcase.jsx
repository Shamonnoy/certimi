"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CertificateElementContent } from "@/components/templates/CertificatePreview";
import { CANVAS_DIMENSIONS, CERTIFICATE_TEMPLATES } from "@/lib/mockData";

const SHOWCASE_TEMPLATE_IDS = [
  { id: "classic-academic", label: "Classic" },
  { id: "modern-tech", label: "Modern" },
  { id: "minimal-completion", label: "Minimal" },
];

export default function LandingShowcase() {
  const [activeId, setActiveId] = useState(SHOWCASE_TEMPLATE_IDS[0].id);
  const [showSampleData, setShowSampleData] = useState(true);
  const frameRef = useRef(null);
  const [scale, setScale] = useState(0.72);

  const template =
    CERTIFICATE_TEMPLATES.find((t) => t.id === activeId) ||
    CERTIFICATE_TEMPLATES[0];
  const dims = CANVAS_DIMENSIONS[template.orientation || "landscape"];

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const updateScale = () => {
      const style = window.getComputedStyle(el);
      const padX =
        parseFloat(style.paddingLeft || "0") +
        parseFloat(style.paddingRight || "0");
      const availableWidth = Math.max(200, el.clientWidth - padX);
      const nextScale = Math.min(0.84, availableWidth / dims.width);
      setScale(nextScale);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [dims.width]);

  const scaledWidth = Math.round(dims.width * scale);
  const scaledHeight = Math.round(dims.height * scale);
  const orientationLabel =
    template.orientation === "portrait" ? "A4 Portrait" : "A4 Landscape";

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#262626] bg-[#111111] shadow-[0_-12px_60px_-15px_rgba(99,102,241,0.28)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/70 to-transparent z-20"
      />
      {/* Precision chrome toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262626] bg-[#141414] px-3 py-2 sm:px-4">
        <div
          className="flex items-center gap-1 overflow-x-auto"
          role="tablist"
          aria-label="Preview template"
        >
          {SHOWCASE_TEMPLATE_IDS.map((item) => {
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveId(item.id)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#222222] text-[#FAFAFA] border border-[#333333]"
                    : "text-[#A3A3A3] border border-transparent hover:bg-[#1A1A1A] hover:text-[#FAFAFA]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="inline-flex rounded-md border border-[#262626] bg-[#0A0A0A] p-0.5"
            role="group"
            aria-label="Preview data mode"
          >
            <button
              type="button"
              onClick={() => setShowSampleData(true)}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                showSampleData
                  ? "bg-[#222222] text-[#FAFAFA]"
                  : "text-[#737373] hover:text-[#FAFAFA]"
              }`}
            >
              Sample
            </button>
            <button
              type="button"
              onClick={() => setShowSampleData(false)}
              className={`rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                !showSampleData
                  ? "bg-[#222222] text-[#FAFAFA]"
                  : "text-[#737373] hover:text-[#FAFAFA]"
              }`}
            >
              Tokens
            </button>
          </div>

          <span className="hidden sm:inline font-mono text-[11px] text-[#737373] tabular-nums">
            {dims.width} × {dims.height}
          </span>

          <span
            className="hidden md:inline-block h-3.5 w-px bg-[#262626]"
            aria-hidden="true"
          />

          <Link
            href={`/editor?template=${encodeURIComponent(template.id)}`}
            className="hidden md:inline-flex items-center gap-1 text-[11px] font-medium text-[#A3A3A3] hover:text-[#FAFAFA] transition-colors"
          >
            <span>Edit</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Inset drafting frame */}
      <div className="bg-[#0F0F0F] p-1.5 sm:p-2">
        <div
          ref={frameRef}
          className="editor-workspace-grid flex items-center justify-center rounded-lg border border-[#222222] px-3 py-6 sm:px-8 sm:py-10"
        >
          <div
            className="relative shrink-0 overflow-hidden bg-white ring-1 ring-black/15 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.85),0_4px_16px_rgba(0,0,0,0.55)]"
            style={{
              width: `${scaledWidth}px`,
              height: `${scaledHeight}px`,
            }}
            aria-label={`${template.name} certificate preview`}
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
              {template.elements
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
                      replacePlaceholders={showSampleData}
                      hideValidationBadges
                    />
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Minimal metadata footer strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#262626] bg-[#141414] px-3 py-2 text-[11px] text-[#737373] sm:px-4">
        <p className="font-mono tabular-nums">
          {orientationLabel} · {dims.width}×{dims.height} px · Client-side PDF / 2× PNG / ZIP
        </p>
        <span className="hidden sm:inline text-[#A3A3A3]">
          {template.name}
        </span>
      </div>
    </div>
  );
}
