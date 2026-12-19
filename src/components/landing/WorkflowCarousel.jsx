"use client";

import { useEffect, useState } from "react";
import Autoplay from "embla-carousel-autoplay";
import {
  Download,
  FileSpreadsheet,
  Fingerprint,
  Pause,
  PenTool,
  Play,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

const WORKFLOW_SLIDES = [
  {
    index: "01",
    title: "Design",
    tag: "Canvas & Layers",
    icon: PenTool,
    description:
      "10 built-in templates across 5 categories (Landscape & Portrait), A4/Letter/custom 200–2400 px artboards, layer lock/visibility, and PNG/JPG/WebP/SVG uploads (up to 8 MB).",
  },
  {
    index: "02",
    title: "Import Data",
    tag: "PapaParse & SheetJS",
    icon: FileSpreadsheet,
    description:
      "Browser-only .csv, .xlsx, and .xls parsing (up to 15 MB) via PapaParse and SheetJS—no server uploads.",
  },
  {
    index: "03",
    title: "Map & Format",
    tag: "Placeholders & Rules",
    icon: SlidersHorizontal,
    description:
      "Auto-suggested {{placeholder}} mappings, concat / coalesce / initials / first_word operations, case/trim/prefix/suffix/fallback formatting, and Excel serial/ISO dates.",
  },
  {
    index: "04",
    title: "Generate IDs",
    tag: "ID Validation",
    icon: Fingerprint,
    description:
      "Sequential, Random Unique, UUID (v4), or Manual Certificate IDs with custom formats ({PREFIX}-{YEAR}-{NUM}) and duplicate/empty/format validation.",
  },
  {
    index: "05",
    title: "Preview & Export",
    tag: "PDF, 2× PNG & ZIP",
    icon: Download,
    description:
      "Live recipient preview before export, single PDF or 2× PNG downloads, and bulk .zip batches (Current, Selected Participants, All Participants) with progress and cancellation.",
  },
];

export default function WorkflowCarousel() {
  const [api, setApi] = useState(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [autoplayPlugin] = useState(() =>
    Autoplay({
      delay: 4200,
      stopOnInteraction: false,
      stopOnMouseEnter: true,
    })
  );

  // Sync active slide index with Embla
  useEffect(() => {
    if (!api) return;

    const handleSelect = () => {
      setActiveIndex(api.selectedScrollSnap());
    };

    handleSelect();
    api.on("select", handleSelect);
    api.on("reInit", handleSelect);
    return () => {
      api.off("select", handleSelect);
      api.off("reInit", handleSelect);
    };
  }, [api]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (!api || typeof window === "undefined") return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const autoplay = api.plugins()?.autoplay;
    if (!autoplay) return;

    const syncMotionPreference = (matches) => {
      if (matches) {
        autoplay.stop();
        setIsPlaying(false);
      }
    };

    syncMotionPreference(mediaQuery.matches);
    const listener = (event) => syncMotionPreference(event.matches);
    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, [api]);

  const togglePlayPause = () => {
    const autoplay = api?.plugins()?.autoplay;
    if (!autoplay) return;
    if (isPlaying) {
      autoplay.stop();
      setIsPlaying(false);
    } else {
      autoplay.play();
      setIsPlaying(true);
    }
  };

  const handleFocusCapture = () => {
    const autoplay = api?.plugins()?.autoplay;
    if (autoplay && isPlaying) {
      autoplay.stop();
    }
  };

  const handleBlurCapture = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      const autoplay = api?.plugins()?.autoplay;
      if (autoplay && isPlaying) {
        autoplay.play();
      }
    }
  };

  return (
    <Carousel
      setApi={setApi}
      opts={{ align: "center", loop: true }}
      plugins={[autoplayPlugin]}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
      aria-label="End-to-end studio workflow"
      className="w-full"
    >
      {/* Section Header */}
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="text-sm font-semibold tracking-tight text-[#FAFAFA]">
          End-to-end studio workflow
        </h2>
        <span className="font-mono text-[11px] text-[#737373] tabular-nums">
          {String(activeIndex + 1).padStart(2, "0")} /{" "}
          {String(WORKFLOW_SLIDES.length).padStart(2, "0")}
        </span>
      </div>

      {/* 3-card active-center focus track with symmetric viewport mask */}
      <div
        className="relative w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]"
      >
        <CarouselContent className="ml-0 items-center py-3">
          {WORKFLOW_SLIDES.map((slide, idx) => {
            const Icon = slide.icon;
            const isActive = idx === activeIndex;
            return (
              <CarouselItem
                key={slide.index}
                className="px-2 basis-[82%] sm:basis-[56%] md:basis-[42%] lg:basis-[38%]"
              >
                <article
                  onClick={() => {
                    if (!isActive) api?.scrollTo(idx);
                  }}
                  className={`pointer-events-auto relative flex flex-col justify-between overflow-hidden rounded-xl border transition-all duration-300 ${
                    isActive
                      ? "min-h-[248px] border-[#404040] bg-[#141414] p-6 opacity-100 scale-100 z-10 shadow-[0_16px_48px_-16px_rgba(0,0,0,0.8)]"
                      : "min-h-[224px] border-[#262626] bg-[#111111] p-5 opacity-45 scale-95 hover:opacity-75 cursor-pointer"
                  }`}
                >
                {/* Subtle #4F46E5 top rim on active center card */}
                {isActive && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#4F46E5]/80 to-transparent"
                  />
                )}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`font-mono text-[11px] font-medium tracking-wider tabular-nums ${
                          isActive ? "text-[#818CF8]" : "text-[#737373]"
                        }`}
                      >
                        {slide.index}
                      </span>
                      <h3 className="text-sm font-semibold tracking-[-0.01em] text-[#FAFAFA]">
                        {slide.title}
                      </h3>
                    </div>

                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                        isActive
                          ? "border-[#333333] bg-[#1A1A1A] text-[#FAFAFA]"
                          : "border-[#262626] bg-[#141414] text-[#737373]"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>

                  <p
                    className={`mt-3.5 text-xs sm:text-[13px] leading-relaxed ${
                      isActive ? "text-[#D4D4D4]" : "text-[#A3A3A3]"
                    }`}
                  >
                    {slide.description}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#262626]/80">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#737373]">
                    {slide.tag}
                  </span>
                </div>
              </article>
            </CarouselItem>
          );
        })}
        </CarouselContent>
      </div>

      {/* Bottom centered control bar: <  [pill + dots]  >  |  Play/Pause */}
      <div className="mt-5 flex items-center justify-center gap-3">
        <CarouselPrevious className="static inset-auto my-0 shrink-0 translate-x-0 translate-y-0 h-8 w-8 rounded-full border-[#262626] bg-[#111111] text-[#A3A3A3] hover:border-[#404040] hover:bg-[#1A1A1A] hover:text-[#FAFAFA]" />

        <div
          className="flex shrink-0 items-center gap-1.5 px-1"
          role="tablist"
          aria-label="Workflow steps"
        >
          {WORKFLOW_SLIDES.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.index}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Go to step ${slide.index}: ${slide.title}`}
                onClick={() => api?.scrollTo(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  active
                    ? "w-6 bg-[#FAFAFA]"
                    : "w-1.5 bg-[#2E2E2E] hover:bg-[#525252]"
                }`}
              />
            );
          })}
        </div>

        <CarouselNext className="static inset-auto my-0 shrink-0 translate-x-0 translate-y-0 h-8 w-8 rounded-full border-[#262626] bg-[#111111] text-[#A3A3A3] hover:border-[#404040] hover:bg-[#1A1A1A] hover:text-[#FAFAFA]" />

        <span className="h-3.5 w-px shrink-0 bg-[#262626]" aria-hidden="true" />

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={togglePlayPause}
          aria-label={isPlaying ? "Pause workflow autoplay" : "Play workflow autoplay"}
          aria-pressed={!isPlaying}
          className="h-8 w-8 shrink-0 rounded-full border-[#262626] bg-[#111111] text-[#A3A3A3] hover:border-[#404040] hover:bg-[#1A1A1A] hover:text-[#FAFAFA]"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </Button>
      </div>
    </Carousel>
  );
}
