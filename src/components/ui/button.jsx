"use client";

import Link from "next/link";

const VARIANT_CLASSES = {
  primary:
    "bg-[#4F46E5] text-white border border-[#4F46E5] hover:bg-[#4338CA] active:bg-[#3730A3]",
  secondary:
    "bg-[#1A1A1A] text-[#FAFAFA] border border-[#262626] hover:bg-[#222222] hover:border-[#3F3F46]",
  outline:
    "bg-transparent text-[#818CF8] border border-[#4F46E5] hover:bg-[#4F46E5]/10",
  ghost:
    "bg-transparent text-[#A3A3A3] border border-transparent hover:bg-[#1A1A1A] hover:text-[#FAFAFA]",
  danger:
    "bg-[#1A1A1A] text-[#F87171] border border-[#262626] hover:bg-[#EF4444]/10 hover:border-[#EF4444]/40",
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
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-1 focus-visible:ring-offset-[#0A0A0A]",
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
