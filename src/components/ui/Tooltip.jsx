"use client";

export default function Tooltip({
  label,
  shortcut,
  position = "bottom",
  children,
}) {
  const positionClasses =
    position === "top"
      ? "bottom-full left-1/2 -translate-x-1/2 mb-1.5"
      : position === "right"
        ? "left-full top-1/2 -translate-y-1/2 ml-1.5"
        : position === "left"
          ? "right-full top-1/2 -translate-y-1/2 mr-1.5"
          : "top-full left-1/2 -translate-x-1/2 mt-1.5";

  return (
    <div className="relative inline-flex group/tooltip">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute z-50 hidden group-hover/tooltip:inline-flex group-focus-within/tooltip:inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#252D3A] bg-[#161B26] px-2 py-1 text-[11px] font-medium text-[#F9FAFB] shadow-sm ${positionClasses}`}
      >
        <span>{label}</span>
        {shortcut && (
          <kbd className="rounded bg-[#252D3A] px-1 py-0.2 font-mono text-[10px] text-[#9CA3AF]">
            {shortcut}
          </kbd>
        )}
      </span>
    </div>
  );
}
