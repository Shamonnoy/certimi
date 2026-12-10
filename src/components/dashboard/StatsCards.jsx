import { FolderKanban, Award } from "lucide-react";

export default function StatsCards({
  totalProjects = 0,
  totalCertificates = 0,
}) {
  const stats = [
    {
      label: "Total Projects",
      value: totalProjects.toLocaleString(),
      hint: "Saved certificate templates & drafts",
      icon: FolderKanban,
    },
    {
      label: "Total Certificates Generated",
      value: totalCertificates.toLocaleString(),
      hint: "Across all completed project batches",
      icon: Award,
    },
  ];

  return (
    <section
      aria-label="Workspace statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      {stats.map((stat) => {
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="flex items-start justify-between rounded-xl border border-[#252D3A] bg-[#111827] px-5 py-4"
          >
            <div>
              <p className="text-xs font-medium text-[#9CA3AF]">{stat.label}</p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#F9FAFB]">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-[#6B7280]">{stat.hint}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#3B82F6]/15 text-[#60A5FA]">
              <Icon className="h-4.5 w-4.5" strokeWidth={1.85} aria-hidden="true" />
            </div>
          </div>
        );
      })}
    </section>
  );
}
