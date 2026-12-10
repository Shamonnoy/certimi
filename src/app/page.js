"use client";

import AppLayout from "@/components/layout/AppLayout";
import WelcomeSection from "@/components/dashboard/WelcomeSection";
import StatsCards from "@/components/dashboard/StatsCards";
import RecentProjects from "@/components/dashboard/RecentProjects";
import { useProjectsStore } from "@/lib/projectsStore";

export default function DashboardPage() {
  const { projects, restoreSampleProjects } = useProjectsStore();

  const totalCertificates = projects.reduce(
    (sum, item) => sum + (item.certificatesGenerated || 0),
    0
  );

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Overview of your certificate templates and recent projects"
    >
      <div className="space-y-6">
        <WelcomeSection />
        <StatsCards
          totalProjects={projects.length}
          totalCertificates={totalCertificates}
        />
        <RecentProjects
          projects={projects}
          onRestoreSamples={restoreSampleProjects}
        />
      </div>
    </AppLayout>
  );
}
