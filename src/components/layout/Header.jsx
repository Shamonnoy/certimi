"use client";

import { Menu, Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import Logo from "@/components/ui/Logo";

export default function Header({
  title,
  subtitle,
  action,
  onOpenMenu,
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#252D3A] bg-[#0D1117] px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#252D3A] bg-[#111827] text-[#9CA3AF] hover:bg-[#161B26] hover:text-[#F9FAFB]"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="lg:hidden">
          <Logo href="/" compact />
        </div>

        <div className="min-w-0">
          {title && (
            <h1 className="truncate text-base font-semibold text-[#F9FAFB]">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="hidden sm:block truncate text-xs text-[#9CA3AF]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {action !== undefined ? (
          action
        ) : (
          <Button href="/editor" size="md">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Create New Certificate</span>
            <span className="sm:hidden">New</span>
          </Button>
        )}
      </div>
    </header>
  );
}
