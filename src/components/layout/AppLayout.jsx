"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function AppLayout({
  title,
  subtitle,
  headerAction,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#FAFAFA]">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-60 flex flex-col min-h-screen min-w-0 overflow-x-hidden">
        <Header
          title={title}
          subtitle={subtitle}
          action={headerAction}
          onOpenMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}
