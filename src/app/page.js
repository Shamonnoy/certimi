import Link from "next/link";
import { ArrowRight, ExternalLink, LayoutTemplate, PenTool } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { Button } from "@/components/ui/button";
import LandingShowcase from "@/components/landing/LandingShowcase";

const REPO_URL = "https://github.com/shamonnoy/certimi";

const WORKFLOW_STEPS = [
  {
    index: "01",
    title: "Design",
    description:
      "Start from a landscape or portrait template, place text, shapes, images, and signature blocks on an exact artboard.",
  },
  {
    index: "02",
    title: "Map & IDs",
    description:
      "Import CSV or Excel sheets, map columns to placeholders, format dates or names, and generate unique Certificate IDs.",
  },
  {
    index: "03",
    title: "Export",
    description:
      "Render single PDF or PNG certificates or batch-export selected and full datasets into a single ZIP archive locally.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#fafafa] flex flex-col">
      {/* Single-row top bar */}
      <header className="sticky top-0 z-30 border-b border-[#262626] bg-[#0a0a0a]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 sm:h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Logo href="/" compact />

          <nav
            aria-label="Landing navigation"
            className="flex items-center gap-2 sm:gap-5"
          >
            <Link
              href="/templates"
              className="hidden sm:inline text-sm font-medium text-[#a3a3a3] hover:text-[#fafafa] transition-colors"
            >
              Templates
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1 text-sm font-medium text-[#a3a3a3] hover:text-[#fafafa] transition-colors"
            >
              <span>GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <Button
              size="sm"
              className="sm:h-9 sm:px-4"
              nativeButton={false}
              render={<Link href="/dashboard" />}
            >
              <span>Open Studio</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Tight Hero */}
        <section className="mx-auto max-w-5xl px-4 pt-12 pb-10 sm:px-6 sm:pt-16 sm:pb-12">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight text-[#fafafa] sm:text-5xl sm:leading-[1.08]">
              Local-first certificate studio.
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#a3a3a3] leading-relaxed">
              Template editor, CSV/Excel column mapping, unique ID generation,
              and bulk PDF, PNG, or ZIP export directly in your browser.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
              <Button
                variant="default"
                size="lg"
                className="w-full sm:w-auto px-4"
                nativeButton={false}
                render={<Link href="/editor" />}
              >
                <PenTool className="h-4 w-4" aria-hidden="true" />
                <span>Open Editor</span>
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto px-4 border border-[#262626]"
                nativeButton={false}
                render={<Link href="/templates" />}
              >
                <LayoutTemplate
                  className="h-4 w-4 text-[#a3a3a3]"
                  aria-hidden="true"
                />
                <span>Browse Templates</span>
              </Button>
            </div>
          </div>
        </section>

        {/* Framed Visual Showcase */}
        <section
          aria-label="Certificate artboard preview"
          className="mx-auto max-w-5xl px-4 pb-12 sm:px-6 sm:pb-16"
        >
          <LandingShowcase />
        </section>

        {/* Compact 3-Step Workflow Strip */}
        <section
          aria-label="Workflow overview"
          className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 sm:pb-20"
        >
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-[#262626] bg-[#262626] md:grid-cols-3">
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.index}
                className="bg-[#111111] p-5 sm:p-6 flex flex-col gap-2"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-medium text-[#818cf8] tabular-nums">
                    {step.index}
                  </span>
                  <h2 className="text-sm font-semibold text-[#fafafa]">
                    {step.title}
                  </h2>
                </div>
                <p className="text-xs sm:text-[13px] text-[#a3a3a3] leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#262626] bg-[#0a0a0a]">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-xs text-[#a3a3a3] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="tabular-nums">
            100% browser-only · Zero AI · MIT License
          </p>
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <Link
              href="/dashboard"
              className="hover:text-[#fafafa] transition-colors"
            >
              Dashboard
            </Link>
            <Link
              href="/templates"
              className="hover:text-[#fafafa] transition-colors"
            >
              Templates
            </Link>
            <Link
              href="/editor"
              className="hover:text-[#fafafa] transition-colors"
            >
              Editor
            </Link>
            <Link
              href="/settings"
              className="hover:text-[#fafafa] transition-colors"
            >
              Settings
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
