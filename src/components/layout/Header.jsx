"use client";

import Link from "next/link";
import { Menu, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "@/components/ui/Logo";

export default function Header({
  title,
  subtitle,
  action,
  onOpenMenu,
}) {
  return (
    <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-2 sm:gap-4 border-b border-[#262626] bg-[#111111] px-3 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <Button
          variant="outline"
          size="icon-sm"
          onClick={onOpenMenu}
          className="lg:hidden shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </Button>

        <div className="lg:hidden shrink-0">
          <Logo href="/" compact />
        </div>

        <div className="min-w-0">
          {title && (
            <h1 className="truncate text-sm sm:text-base font-semibold text-[#FAFAFA]">
              {title}
            </h1>
          )}
          {subtitle && (
            <p className="hidden sm:block truncate text-xs text-[#A3A3A3]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {action !== undefined ? (
          action
        ) : (
          <Button
            size="sm"
            className="sm:h-9 sm:px-4"
            nativeButton={false}
            render={<Link href="/editor" />}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Create New Certificate</span>
            <span className="sm:hidden">New</span>
          </Button>
        )}
      </div>
    </header>
  );
}
