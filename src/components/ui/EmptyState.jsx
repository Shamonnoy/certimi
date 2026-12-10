export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  className = "",
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-[#252D3A] bg-[#111827] px-6 py-14 ${className}`}
    >
      {Icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#161B26] border border-[#252D3A] text-[#9CA3AF]">
          <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#F9FAFB]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-[#9CA3AF] leading-relaxed">
          {description}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
