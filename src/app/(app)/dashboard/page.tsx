import { requireUser } from "@/lib/current-user";
import { ProgramDashboard } from "@/components/dashboard/program-dashboard";
import { ProgramNav } from "@/components/program/program-nav";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  await requireUser();
  return (
    <div>
      <PageHeader
        eyebrow="Program"
        title="The program, at a glance"
        lede={
          <>
            45 documented use cases and 15 with quantified, positive ROI by
            December 31. Counts and percentages only — never dollars.
          </>
        }
      />
      <div className="mt-8">
        <ProgramNav />
      </div>
      <div className="mt-10">
        <ProgramDashboard />
      </div>
    </div>
  );
}
