import { requireUser } from "@/lib/current-user";
import { STATUSES } from "@/lib/domain";
import { getProgramCounts } from "@/server/dashboard-queries";
import { GraphGallery } from "@/components/graphs/graph-gallery";
import { ProgramNav } from "@/components/program/program-nav";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Pipeline drawings" };

export default async function GraphsPage() {
  await requireUser();
  const counts = await getProgramCounts();
  const live = STATUSES.map((s) => counts.byStatus[s]);

  return (
    <div>
      <PageHeader
        eyebrow="Program"
        title="Pipeline drawings"
        lede={
          <>
            Twenty-six drawings of the same seven counts: the bar chart this
            replaced, the fifteen the current one was chosen from, five ways to
            restructure it as a sales funnel, and five we have not built yet.
            Every drawing reads the live casebook — switch the data at the top
            and they all redraw together, which is how they were compared in
            the first place.
          </>
        }
      />
      <div className="mt-8">
        <ProgramNav />
      </div>
      <div className="mt-8">
        <GraphGallery live={live} />
      </div>
    </div>
  );
}
