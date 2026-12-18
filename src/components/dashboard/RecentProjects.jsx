"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  Calendar,
  FolderPlus,
  LayoutTemplate,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import EmptyState from "@/components/ui/EmptyState";
import CertificatePreview from "@/components/templates/CertificatePreview";

export default function RecentProjects({
  projects = [],
  onRestoreSamples,
}) {
  return (
    <section aria-labelledby="recent-projects-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2
            id="recent-projects-heading"
            className="text-base font-semibold text-[#FAFAFA]"
          >
            Recent Projects
          </h2>
          <p className="mt-0.5 text-xs text-[#A3A3A3]">
            Resume an existing project or start from a template
          </p>
        </div>

        {projects.length > 0 && (
          <Link
            href="/projects"
            className="text-xs font-medium text-[#818CF8] hover:text-[#6366F1] transition-colors"
          >
            View all projects
          </Link>
        )}
      </div>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderPlus}
          title="No certificate projects yet"
          description="Create your first certificate design from scratch or choose a ready-to-use layout from the template gallery."
          action={
            <Button size="lg" nativeButton={false} render={<Link href="/editor" />}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create New Certificate</span>
            </Button>
          }
          secondaryAction={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button variant="secondary" size="lg" nativeButton={false} render={<Link href="/templates" />}>
                <LayoutTemplate className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                <span>Browse Templates</span>
              </Button>
              {onRestoreSamples && (
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={onRestoreSamples}
                >
                  Load sample projects
                </Button>
              )}
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.slice(0, 3).map((project) => (
            <Card
              key={project.id}
              className="group flex flex-col p-3.5 transition-colors hover:border-[#3F3F46]"
            >
              <Link
                href={`/editor?project=${encodeURIComponent(project.id)}`}
                className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] rounded-lg"
              >
                <CertificatePreview
                  templateId={project.templateId}
                  elements={project.elements}
                  orientation={project.orientation}
                  canvasDimensions={project.canvasDimensions}
                  canvasBackground={project.canvasBackground}
                />
              </Link>

              <div className="mt-3 flex items-start justify-between gap-2 px-0.5">
                <div className="min-w-0">
                  <Link
                    href={`/editor?project=${encodeURIComponent(project.id)}`}
                    className="block truncate text-sm font-semibold text-[#FAFAFA] group-hover:text-[#818CF8] transition-colors"
                  >
                    {project.name}
                  </Link>
                  <div className="mt-1 flex items-center gap-3 text-xs text-[#A3A3A3]">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="h-3.5 w-3.5 text-[#737373]" aria-hidden="true" />
                      {project.lastModified}
                    </span>
                    <span className="capitalize text-[#737373]">{project.orientation}</span>
                  </div>
                </div>

                <Link
                  href={`/editor?project=${encodeURIComponent(project.id)}`}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#262626] bg-[#1A1A1A] text-[#A3A3A3] hover:border-[#4F46E5] hover:text-[#FAFAFA] transition-colors"
                  aria-label={`Open ${project.name}`}
                >
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
