"use client";

import Link from "next/link";
import { ArrowRight, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import CertificatePreview from "./CertificatePreview";

export default function TemplateCard({ template }) {
  const isPortrait = template.orientation === "portrait";

  return (
    <Card className="flex flex-col p-3.5 transition-colors hover:border-[#3F3F46]">
      <CertificatePreview
        templateId={template.id}
        orientation={template.orientation}
        replacePlaceholders
      />

      <div className="mt-3.5 flex flex-1 flex-col justify-between gap-3 px-0.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <Badge variant="secondary">{template.category}</Badge>
            <Badge
              variant="outline"
              className="inline-flex items-center gap-1 text-[#737373] capitalize tabular-nums"
            >
              {isPortrait ? (
                <RectangleVertical className="h-3 w-3" aria-hidden="true" />
              ) : (
                <RectangleHorizontal className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{template.orientation}</span>
            </Badge>
          </div>

          <h3 className="mt-2 text-sm font-semibold text-foreground">
            {template.name}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed line-clamp-2">
            {template.description}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-between hover:border-primary hover:text-foreground"
          nativeButton={false}
          render={<Link href={`/editor?template=${encodeURIComponent(template.id)}`} />}
        >
          <span>Use Template</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </Card>
  );
}
