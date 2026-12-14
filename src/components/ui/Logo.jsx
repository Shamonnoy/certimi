import Link from "next/link";
import { Award } from "lucide-react";

export default function Logo({
  href = "/",
  showTagline = false,
  compact = false,
}) {
  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#262626] bg-[#1A1A1A] text-[#FAFAFA]">
        <Award className="h-4.5 w-4.5" strokeWidth={2} aria-hidden="true" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-tight text-[#FAFAFA]">
            CerTimi
          </span>
          {showTagline && (
            <span className="mt-0.5 text-[11px] font-normal text-[#A3A3A3]">
              Local certificate studio
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
      aria-label="CerTimi Home"
    >
      {content}
    </Link>
  );
}
