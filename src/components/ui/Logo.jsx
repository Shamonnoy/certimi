import Link from "next/link";

export default function Logo({
  href = "/",
  showTagline = false,
  compact = false,
}) {
  const content = (
    <span className="inline-flex items-center select-none">
      <span className="flex flex-col leading-none">
        <span className="text-[25px] font-semibold tracking-tight text-[#FAFAFA]">
          Cer<span className="text-[#4F46E5]">Timi</span>
        </span>
        {!compact && showTagline && (
          <span className="mt-0.5 text-[11px] font-normal text-[#A3A3A3]">
            Local certificate studio
          </span>
        )}
      </span>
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
