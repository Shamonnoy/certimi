import { ArrowRight, Plus, LayoutTemplate } from "lucide-react";
import Button from "@/components/ui/Button";

export default function WelcomeSection() {
  return (
    <section
      aria-labelledby="welcome-heading"
      className="rounded-xl border border-[#252D3A] bg-[#111827] px-6 py-6 sm:px-8 sm:py-7"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-medium uppercase tracking-wider text-[#60A5FA]">
            CerTimi Workspace
          </p>
          <h2
            id="welcome-heading"
            className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-[#F9FAFB]"
          >
            Certificates made simple.
          </h2>
          <p className="mt-2 text-sm text-[#9CA3AF] leading-relaxed">
            Design clean certificate templates, place dynamic recipient fields,
            and prepare bulk certificate runs without clutter or complexity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button href="/templates" variant="secondary" size="md">
            <LayoutTemplate className="h-4 w-4 text-[#9CA3AF]" aria-hidden="true" />
            <span>Browse Templates</span>
          </Button>
          <Button href="/editor" variant="primary" size="md">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create New Certificate</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
