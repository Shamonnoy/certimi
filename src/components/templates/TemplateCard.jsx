"use client";

import { ArrowRight, RectangleHorizontal, RectangleVertical } from "lucide-react";
import Button from "@/components/ui/Button";
import CertificatePreview from "./CertificatePreview";

export default function TemplateCard({ template }) {
  const isPortrait = template.orientation === "portrait";

  return (
    <article className="flex flex-col rounded-xl border border-[#252D3A] bg-[#111827] p-3.5 transition-colors hover:border-[#3B82F6]/60">
      <CertificatePreview
        templateId={template.id}
        orientation={template.orientation}
        replacePlaceholders
      />

      <div className="mt-3.5 flex flex-1 flex-col justify-between gap-3 px-0.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-md bg-[#161B26] border border-[#252D3A] px-2 py-0.5 text-[11px] font-medium text-[#9CA3AF]">
              {template.category}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B7280] capitalize">
              {isPortrait ? (
                <RectangleVertical className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <RectangleHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {template.orientation}
            </span>
          </div>

          <h3 className="mt-2 text-sm font-semibold text-[#F9FAFB]">
            {template.name}
          </h3>
          <p className="mt-1 text-xs text-[#9CA3AF] leading-relaxed line-clamp-2">
            {template.description}
          </p>
        </div>

        <Button
          href={`/editor?template=${encodeURIComponent(template.id)}`}
          variant="secondary"
          size="sm"
          className="w-full justify-between hover:border-[#3B82F6] hover:text-[#60A5FA]"
        >
          <span>Use Template</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
}
