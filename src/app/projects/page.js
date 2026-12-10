"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  FolderKanban,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import AppLayout from "@/components/layout/AppLayout";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import CertificatePreview from "@/components/templates/CertificatePreview";
import { CERTIFICATE_TEMPLATES } from "@/lib/mockData";
import { useProjectsStore } from "@/lib/projectsStore";

export default function ProjectsPage() {
  const { projects, deleteProject, restoreSampleProjects } = useProjectsStore();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter((project) =>
      project.name.toLowerCase().includes(query)
    );
  }, [projects, searchQuery]);

  const getTemplateName = (templateId) => {
    const found = CERTIFICATE_TEMPLATES.find((t) => t.id === templateId);
    return found ? found.name : "Custom Layout";
  };

  return (
    <AppLayout
      title="Projects"
      subtitle="Manage saved certificate designs and drafts"
    >
      <div className="space-y-6">
        {/* Search & Summary bar */}
        <div className="flex flex-col gap-3 rounded-xl border border-[#252D3A] bg-[#111827] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-medium text-[#9CA3AF]">
            Showing{" "}
            <span className="font-semibold text-[#F9FAFB]">
              {filteredProjects.length}
            </span>{" "}
            of {projects.length} saved{" "}
            {projects.length === 1 ? "project" : "projects"}
          </p>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter projects..."
              aria-label="Filter projects"
              className="h-8 w-full sm:w-64 rounded-lg border border-[#252D3A] bg-[#0D1117] pl-8 pr-3 text-xs text-[#F9FAFB] placeholder:text-[#6B7280] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        </div>

        {/* Listing or Empty State */}
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No saved projects"
            description="Your saved certificate projects will appear here. Start a new design in the editor or load sample projects to explore."
            action={
              <Button href="/editor" size="md">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create New Certificate</span>
              </Button>
            }
            secondaryAction={
              <Button
                variant="secondary"
                size="md"
                onClick={restoreSampleProjects}
              >
                Restore Sample Projects
              </Button>
            }
          />
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No projects match your filter"
            description={`No saved project matched "${searchQuery}". Try a different keyword.`}
            action={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSearchQuery("")}
              >
                Clear search
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="flex flex-col rounded-xl border border-[#252D3A] bg-[#111827] p-3.5 transition-colors hover:border-[#3B82F6]/60"
              >
                <Link
                  href={`/editor?project=${encodeURIComponent(project.id)}`}
                  className="block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
                >
                  <CertificatePreview
                    templateId={project.templateId}
                    elements={project.elements}
                    orientation={project.orientation}
                    canvasDimensions={project.canvasDimensions}
                    canvasBackground={project.canvasBackground}
                  />
                </Link>

                <div className="mt-3.5 flex flex-1 flex-col justify-between gap-3 px-0.5">
                  <div>
                    <h2 className="truncate text-sm font-semibold text-[#F9FAFB]">
                      {project.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#9CA3AF]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#6B7280]" aria-hidden="true" />
                        {project.lastModified}
                      </span>
                      <span className="text-[#6B7280]">
                        {getTemplateName(project.templateId)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#252D3A]">
                    <Button
                      href={`/editor?project=${encodeURIComponent(project.id)}`}
                      variant="secondary"
                      size="sm"
                      className="flex-1 hover:border-[#3B82F6] hover:text-[#60A5FA]"
                    >
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open Project</span>
                    </Button>
                    <Button
                      variant="danger"
                      size="icon"
                      onClick={() => deleteProject(project.id)}
                      aria-label={`Delete ${project.name}`}
                      title={`Delete ${project.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
