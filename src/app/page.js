import Link from "next/link";
import { ArrowRight, ArrowUpRight, HardDrive, Menu, ShieldCheck } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import LandingShowcase from "@/components/landing/LandingShowcase";
import WorkflowCarousel from "@/components/landing/WorkflowCarousel";
import LandingFaq from "@/components/landing/LandingFaq";

const REPO_URL = "https://github.com/shamonnoy/certimi";

const WHY_CERTIMI_POINTS = [
  {
    index: "01",
    title: "No Paywalls or Watermarks",
    description:
      "Generate 10 or 1,000 certificates without subscriptions, credit limits, or forced branding.",
  },
  {
    index: "02",
    title: "100% Browser-Only Privacy",
    description:
      "CSV/Excel files, participant names, and exports stay on your machine via localStorage and IndexedDB.",
  },
  {
    index: "03",
    title: "Built for Real Workflows",
    description:
      "Auto-mapped placeholders, unique ID validation, and one-click PNG/PDF/ZIP exports in one studio.",
  },
];

const TECHNICAL_SPECS = [
  {
    label: "Canvas Presets & Range",
    value: "A4 (842×595 / 595×842), Letter (792×612 / 612×792), Custom 200–2400 px",
  },
  {
    label: "Accepted Data Files",
    value: ".csv, .xlsx, .xls · up to 15 MB · multi-sheet Excel support",
  },
  {
    label: "Image Uploads",
    value: "PNG, JPG, WebP, SVG · up to 8 MB per asset",
  },
  {
    label: "Certificate ID Modes",
    value: "Sequential, Random Unique, UUID v4, Manual · duplicate & format validation",
  },
  {
    label: "Output Formats",
    value: "Single PDF (jsPDF), 2× PNG (html-to-image), Bulk ZIP (JSZip)",
  },
  {
    label: "Editor Ergonomics",
    value: "Undo / Redo history, 12 px snap grid, smart guides, live record preview",
  },
];

const TEMPLATE_CATEGORIES = [
  { name: "Academic", count: "2 templates" },
  { name: "Workshop", count: "2 templates" },
  { name: "Course Completion", count: "2 templates" },
  { name: "Achievement", count: "2 templates" },
  { name: "Appreciation", count: "2 templates" },
];

function GitHubMark({ className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-[#0A0A0A] text-[#FAFAFA] flex flex-col">
      {/* Header bar with centered floating pill */}
      <header className="sticky top-0 z-30 border-b border-[#262626]/70 bg-[#0A0A0A]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
          <div className="flex items-center justify-start">
            <Logo href="/" compact />
          </div>

          <nav
            aria-label="Primary landing navigation"
            className="hidden md:flex items-center gap-0.5 rounded-full border border-[#262626] bg-[#111111]/95 p-1 whitespace-nowrap"
          >
            <Link
              href="/templates"
              className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#A3A3A3] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-colors"
            >
              Templates
            </Link>
            <a
              href="#workflow"
              className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#A3A3A3] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-colors"
            >
              Workflow
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium text-[#A3A3A3] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-colors"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3 w-3 text-[#737373]" aria-hidden="true" />
            </a>
          </nav>

          <div className="flex items-center justify-end gap-2">
            <Button
              size="sm"
              className="whitespace-nowrap sm:h-9 sm:px-4"
              nativeButton={false}
              render={<Link href="/dashboard" />}
            >
              <span>Open Studio</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>

            <Sheet>
              <SheetTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    className="md:hidden border-[#262626] bg-[#111111] text-[#A3A3A3] hover:bg-[#1F1F1F] hover:text-[#FAFAFA]"
                    aria-label="Open navigation menu"
                  />
                }
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-72 sm:max-w-72 border-l border-[#262626] bg-[#111111] p-0 flex flex-col gap-0 md:hidden"
              >
                <SheetTitle className="sr-only">Landing navigation</SheetTitle>
                <div className="flex h-16 items-center px-5 border-b border-[#262626]">
                  <Logo href="/" compact />
                </div>
                <nav
                  aria-label="Mobile landing navigation"
                  className="flex flex-col gap-1 p-3"
                >
                  <SheetClose
                    render={
                      <Link
                        href="/templates"
                        className="rounded-lg px-3 py-2 text-sm font-medium text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] transition-colors"
                      />
                    }
                  >
                    Templates
                  </SheetClose>
                  <SheetClose
                    render={
                      <a
                        href="#workflow"
                        className="rounded-lg px-3 py-2 text-sm font-medium text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] transition-colors"
                      />
                    }
                  >
                    Workflow
                  </SheetClose>
                  <SheetClose
                    render={
                      <a
                        href={REPO_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-[#A3A3A3] hover:bg-[#1A1A1A] hover:text-[#FAFAFA] transition-colors"
                      />
                    }
                  >
                    <span>GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#737373]" aria-hidden="true" />
                  </SheetClose>
                  <div className="pt-2 mt-2 border-t border-[#262626]">
                    <SheetClose
                      render={
                        <Button
                          size="sm"
                          className="w-full"
                          nativeButton={false}
                          render={<Link href="/dashboard" />}
                        />
                      }
                    >
                      <span>Open Studio</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </SheetClose>
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Centered Hero Section */}
        <section className="mx-auto max-w-5xl px-4 pt-10 pb-8 sm:px-6 sm:pt-14 sm:pb-10 text-center">
          <div className="mx-auto max-w-2xl flex flex-col items-center">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#737373] tabular-nums">
              Open Source · MIT License
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#FAFAFA] sm:text-5xl sm:leading-[1.05]">
              Local-first certificate studio.
            </h1>
            <p className="mt-3.5 max-w-xl text-sm sm:text-[15px] text-[#A3A3A3] leading-relaxed">
              Template editor, CSV/Excel mapping, unique ID generation, and bulk
              PDF, PNG, or ZIP export directly in your browser.
            </p>

            <div className="mt-6 flex items-center justify-center">
              <Button
                variant="outline"
                size="lg"
                className="px-5 border-[#333333] bg-[#141414] text-[#FAFAFA] hover:bg-[#1F1F1F] hover:border-[#404040]"
                nativeButton={false}
                render={
                  <a
                    href={REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                }
              >
                <GitHubMark className="h-4 w-4 text-[#FAFAFA]" />
                <span>View on GitHub</span>
                <ArrowUpRight
                  className="h-3.5 w-3.5 text-[#A3A3A3]"
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>
        </section>

        {/* Framed Preview Section with Soft Rim Backlight */}
        <section
          aria-label="Certificate artboard preview"
          className="relative overflow-x-clip px-4 pt-4 pb-14 sm:px-6 sm:pt-6 sm:pb-20"
        >
          <div className="relative isolate overflow-visible mx-auto max-w-5xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-10 -top-24 bottom-12 z-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_20%,rgba(99,102,241,0.38),rgba(79,70,229,0.16)_45%,transparent_75%)] blur-3xl"
            />
            <div className="relative z-10">
              <LandingShowcase />
            </div>
          </div>
        </section>

        {/* Why CerTimi Section */}
        <section
          aria-labelledby="why-certimi-heading"
          className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="max-w-2xl">
            <Badge
              variant="outline"
              className="border-[#262626] bg-[#111111] font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#A3A3A3]"
            >
              WHY CERTIMI
            </Badge>
            <h2
              id="why-certimi-heading"
              className="mt-4 text-2xl font-semibold tracking-[-0.02em] text-[#FAFAFA] sm:text-3xl"
            >
              Bulk certificates shouldn&apos;t require a subscription.
            </h2>
            <p className="mt-3 text-sm sm:text-[15px] text-[#A3A3A3] leading-relaxed">
              Most certificate tools lock bulk generation, CSV/Excel mapping,
              custom IDs, and ZIP downloads behind paid plans, watermarks, or
              account walls. CerTimi solves that by running{" "}
              <span className="font-medium text-[#FAFAFA]">
                100% locally in your browser
              </span>
              : free, unlimited batches, zero logins, and zero data leaving your
              device.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {WHY_CERTIMI_POINTS.map((point) => (
              <Card
                key={point.index}
                className="border-[#262626] bg-[#111111] py-0"
              >
                <CardContent className="p-5 sm:p-6 flex flex-col gap-2">
                  <span className="font-mono text-[11px] font-medium tracking-wider text-[#818CF8] tabular-nums">
                    {point.index}
                  </span>
                  <h3 className="text-sm font-semibold tracking-[-0.01em] text-[#FAFAFA]">
                    {point.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#A3A3A3] leading-relaxed">
                    {point.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 1. #workflow — Moving End-to-End Studio Workflow Carousel */}
        <section
          id="workflow"
          aria-label="Workflow pipeline"
          className="mx-auto max-w-5xl overflow-x-clip px-4 pb-14 sm:px-6 sm:pb-16 scroll-mt-20"
        >
          <WorkflowCarousel />
        </section>

        {/* 2. Technical Specs & Supported Formats Strip */}
        <section
          aria-label="Technical specifications and supported formats"
          className="mx-auto max-w-5xl px-4 pb-14 sm:px-6 sm:pb-16"
        >
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-semibold tracking-tight text-[#FAFAFA]">
              Technical specifications &amp; formats
            </h2>
            <span className="font-mono text-[11px] text-[#737373] tabular-nums">
              Client-side runtime
            </span>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[#262626] bg-[#262626] sm:grid-cols-2 lg:grid-cols-3">
            {TECHNICAL_SPECS.map((spec) => (
              <div
                key={spec.label}
                className="bg-[#111111] p-4 sm:p-5 flex flex-col gap-1.5"
              >
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#737373]">
                  {spec.label}
                </p>
                <p className="text-xs sm:text-[13px] text-[#FAFAFA] leading-relaxed tabular-nums">
                  {spec.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Local-First Storage & Privacy Section */}
        <section
          aria-label="Local-first storage and privacy"
          className="mx-auto max-w-5xl px-4 pb-14 sm:px-6 sm:pb-16"
        >
          <div className="rounded-xl border border-[#262626] bg-[#111111] p-5 sm:p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="max-w-xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                  <ShieldCheck className="h-4 w-4 text-[#818CF8]" aria-hidden="true" />
                  <h2>Local-first storage &amp; privacy</h2>
                </div>
                <p className="text-xs sm:text-[13px] text-[#A3A3A3] leading-relaxed">
                  CerTimi executes entirely inside your browser. Zero backend
                  uploads, zero user accounts, zero telemetry, and zero AI
                  dependencies—licensed under MIT.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:max-w-lg w-full">
                <div className="rounded-lg border border-[#262626] bg-[#141414] p-3.5 space-y-1">
                  <p className="font-mono text-[11px] font-medium text-[#FAFAFA]">
                    localStorage
                  </p>
                  <p className="text-[11px] text-[#A3A3A3] leading-relaxed font-mono">
                    certimi.projects.v1 · certimi.settings.v1 · certimi.ui_session.v1.*
                  </p>
                </div>
                <div className="rounded-lg border border-[#262626] bg-[#141414] p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <HardDrive className="h-3.5 w-3.5 text-[#737373]" aria-hidden="true" />
                    <p className="font-mono text-[11px] font-medium text-[#FAFAFA]">
                      IndexedDB
                    </p>
                  </div>
                  <p className="text-[11px] text-[#A3A3A3] leading-relaxed">
                    Offloads heavy drafts, spreadsheets, and embedded images to{" "}
                    <span className="font-mono text-[#FAFAFA]">certimi_storage_v1</span>.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Built-in Template Categories Row */}
        <section
          aria-label="Built-in template categories"
          className="mx-auto max-w-5xl px-4 pb-14 sm:px-6 sm:pb-16"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-[#FAFAFA]">
              10 built-in templates across 5 categories
            </h2>
            <Link
              href="/templates"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#A3A3A3] hover:text-[#FAFAFA] transition-colors"
            >
              <span>Browse all Landscape &amp; Portrait</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            {TEMPLATE_CATEGORIES.map((category) => (
              <Link
                key={category.name}
                href="/templates"
                className="group rounded-lg border border-[#262626] bg-[#111111] px-4 py-3 transition-colors hover:border-[#3F3F46] hover:bg-[#141414]"
              >
                <p className="text-xs font-medium text-[#FAFAFA] group-hover:text-[#818CF8] transition-colors">
                  {category.name}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[#737373] tabular-nums">
                  {category.count}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* 5. Concise Practical FAQ */}
        <section
          aria-label="Frequently asked questions"
          className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 sm:pb-20"
        >
          <div className="mb-4">
            <h2 className="text-sm font-semibold tracking-tight text-[#FAFAFA]">
              Frequently asked questions
            </h2>
          </div>
          <LandingFaq />
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#262626] bg-[#0A0A0A]">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-xs text-[#737373] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="tabular-nums">
            100% browser-only · Zero AI · MIT License
          </p>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[#A3A3A3]"
          >
            <Link
              href="/dashboard"
              className="hover:text-[#FAFAFA] transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/templates"
              className="hover:text-[#FAFAFA] transition-colors"
            >
              Templates
            </Link>
            <Link
              href="/editor"
              className="hover:text-[#FAFAFA] transition-colors"
            >
              Editor
            </Link>
            <Link
              href="/settings"
              className="hover:text-[#FAFAFA] transition-colors"
            >
              Settings
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
