import { FolderKanban, Award } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function StatsCards({
  totalProjects = 0,
  totalCertificates = 0,
}) {
  const stats = [
    {
      label: "Total Projects",
      value: totalProjects.toLocaleString(),
      hint: "Saved certificate layouts and drafts",
      icon: FolderKanban,
    },
    {
      label: "Total Certificates Generated",
      value: totalCertificates.toLocaleString(),
      hint: "Across exported PDF and PNG batch runs",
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
          <Card key={stat.label}>
            <CardContent className="flex items-start justify-between px-5 py-4">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-[#737373]">{stat.hint}</p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground">
                <Icon className="h-4.5 w-4.5" strokeWidth={1.85} aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
