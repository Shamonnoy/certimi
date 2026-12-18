import Link from "next/link";
import { ArrowRight, Plus, LayoutTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function WelcomeSection() {
  return (
    <Card aria-labelledby="welcome-heading">
      <CardContent className="px-4 py-5 sm:px-8 sm:py-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              CerTimi Workspace · Local Batch Studio
            </p>
            <h2
              id="welcome-heading"
              className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-foreground"
            >
              Certificate templates &amp; batch runs.
            </h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Lay out certificate elements, bind CSV or Excel columns to
              placeholders, generate unique IDs, and export single files or ZIP
              archives in the browser.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 shrink-0">
            <Button
              variant="secondary"
              size="lg"
              className="w-full sm:w-auto"
              nativeButton={false}
              render={<Link href="/templates" />}
            >
              <LayoutTemplate className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>Browse Templates</span>
            </Button>
            <Button
              variant="default"
              size="lg"
              className="w-full sm:w-auto"
              nativeButton={false}
              render={<Link href="/editor" />}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create New Certificate</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
