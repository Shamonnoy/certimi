"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  LayoutTemplate,
  PenTool,
  FolderKanban,
  Settings,
  X,
} from "lucide-react";
import Logo from "@/components/ui/Logo";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Templates", href: "/templates", icon: LayoutTemplate },
  { label: "Editor", href: "/editor", icon: PenTool },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Settings", href: "/settings", icon: Settings },
];

function SidebarNav({ onNavigate }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Primary Navigation" className="flex-1 px-3 py-4 space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? "bg-[#1A1A1A] text-[#FAFAFA] border border-[#262626]"
                : "text-[#A3A3A3] border border-transparent hover:bg-[#171717] hover:text-[#FAFAFA]"
            }`}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${
                isActive ? "text-[#818CF8]" : "text-[#737373]"
              }`}
              strokeWidth={1.85}
              aria-hidden="true"
            />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarFooter() {
  return (
    <div className="p-4">
      <Separator className="mb-4" />
      <div className="rounded-lg bg-popover border border-border px-3 py-2.5">
        <p className="text-xs font-medium text-foreground">
          Local-first workspace
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
          Runs in your browser with local storage and IndexedDB.
        </p>
      </div>
    </div>
  );
}

export default function Sidebar({ mobileOpen = false, onClose }) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 bg-[#111111] border-r border-[#262626]">
        <div className="flex h-16 items-center px-5 border-b border-[#262626]">
          <Logo href="/" showTagline />
        </div>
        <SidebarNav />
        <SidebarFooter />
      </aside>

      {/* Mobile & Tablet Sheet drawer */}
      <Sheet
        open={mobileOpen}
        onOpenChange={(open) => {
          if (!open) onClose?.();
        }}
      >
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-64 sm:max-w-64 p-0 bg-[#111111] border-r border-[#262626] flex flex-col gap-0 lg:hidden"
        >
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
          <div className="flex h-14 sm:h-16 items-center justify-between px-4 border-b border-[#262626]">
            <Logo href="/" showTagline />
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <SidebarNav onNavigate={onClose} />
          <SidebarFooter />
        </SheetContent>
      </Sheet>
    </>
  );
}
