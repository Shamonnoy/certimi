"use client";

import { useMemo, useState } from "react";
import { LayoutTemplate, Search } from "lucide-react";
import { CERTIFICATE_TEMPLATES } from "@/lib/mockData";
import TemplateCard from "./TemplateCard";
import EmptyState from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ORIENTATION_OPTIONS = [
  { id: "all", label: "All Formats" },
  { id: "landscape", label: "Landscape" },
  { id: "portrait", label: "Portrait" },
];

export default function TemplateGallery() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedOrientation, setSelectedOrientation] = useState("all");

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(CERTIFICATE_TEMPLATES.map((t) => t.category))
    );
    return ["All", ...unique];
  }, []);

  const filteredTemplates = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return CERTIFICATE_TEMPLATES.filter((template) => {
      const matchesCategory =
        selectedCategory === "All" || template.category === selectedCategory;
      const matchesOrientation =
        selectedOrientation === "all" ||
        template.orientation === selectedOrientation;
      const matchesSearch =
        !query ||
        template.name.toLowerCase().includes(query) ||
        template.category.toLowerCase().includes(query) ||
        template.description.toLowerCase().includes(query);

      return matchesCategory && matchesOrientation && matchesSearch;
    });
  }, [searchQuery, selectedCategory, selectedOrientation]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedOrientation("all");
  };

  return (
    <div className="space-y-6">
      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#262626] bg-[#111111] p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          role="tablist"
          aria-label="Template categories"
        >
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#4F46E5]/15 text-[#FAFAFA] border border-[#4F46E5]/40"
                    : "text-[#A3A3A3] border border-transparent hover:bg-[#1A1A1A] hover:text-[#FAFAFA]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
          <div className="inline-flex self-start sm:self-auto rounded-lg border border-[#262626] bg-[#0A0A0A] p-0.5">
            {ORIENTATION_OPTIONS.map((option) => {
              const active = selectedOrientation === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedOrientation(option.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1A1A1A] text-[#FAFAFA]"
                      : "text-[#A3A3A3] hover:text-[#FAFAFA]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#737373]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates..."
              aria-label="Search templates"
              className="h-8 w-full sm:w-52 rounded-lg pl-8 pr-3 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Gallery Grid or Empty State */}
      {filteredTemplates.length === 0 ? (
        <EmptyState
          icon={LayoutTemplate}
          title="No matching templates"
          description="Try clearing your search query or switching format filters to view all available certificate templates."
          action={
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredTemplates.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </div>
      )}
    </div>
  );
}
