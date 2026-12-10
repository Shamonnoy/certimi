"use client";

import Link from "next/link";

const VARIANT_CLASSES = {
  primary:
    "bg-[#3B82F6] text-white border border-[#3B82F6] hover:bg-[#2563EB] active:bg-[#1D4ED8]",
  secondary:
    "bg-[#161B26] text-[#F9FAFB] border border-[#252D3A] hover:bg-[#1E2534] hover:border-[#374151]",
  outline:
    "bg-transparent text-[#60A5FA] border border-[#3B82F6] hover:bg-[#3B82F6]/10",
  ghost:
    "bg-transparent text-[#9CA3AF] border border-transparent hover:bg-[#161B26] hover:text-[#F9FAFB]",
  danger:
    "bg-[#161B26] text-[#F87171] border border-[#252D3A] hover:bg-[#EF4444]/10 hover:border-[#EF4444]/40",
};

const SIZE_CLASSES = {
  xs: "h-7 px-2.5 text-xs gap-1.5 rounded-md",
  sm: "h-8 px-3 text-xs gap-1.5 rounded-md",
  md: "h-9 px-4 text-sm gap-2 rounded-lg",
  lg: "h-10 px-5 text-sm gap-2 rounded-lg",
  icon: "h-8 w-8 p-0 rounded-md justify-center",
  "icon-sm": "h-7 w-7 p-0 rounded-md justify-center",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  href,
  className = "",
  type = "button",
  disabled = false,
  ...props
}) {
  const classes = [
    "inline-flex items-center justify-center font-medium transition-colors cursor-pointer",
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] focus-visible:ring-offset-1 focus-visible:ring-offset-[#090B10]",
    "disabled:opacity-45 disabled:pointer-events-none",
    VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
    SIZE_CLASSES[size] || SIZE_CLASSES.md,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} disabled={disabled} className={classes} {...props}>
      {children}
    </button>
  );
}
