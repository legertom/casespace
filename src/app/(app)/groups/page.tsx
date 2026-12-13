import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { meetingGroupRuns, users } from "@/db/schema";
import { requireAdmin } from "@/lib/current-user";
import { GroupRunControls } from "@/components/groups/group-run-controls";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Saved groups" };

export default async function GroupsPage() {
  await requireAdmin();
  const runs = await getDb().select({
    id: meetingGroupRuns.id,
    method: meetingGroupRuns.method,
    attendees: meetingGroupRuns.attendees,
    groups: meetingGroupRuns.groups,
    report: meetingGroupRuns.report,
    createdAt: meetingGroupRuns.createdAt,
    creatorName: users.name,
  }).from(meetingGroupRuns).leftJoin(users, eq(meetingGroupRuns.createdBy, users.id))
    .orderBy(desc(meetingGroupRuns.createdAt));
  return <div className="max-w-4xl">
    <PageHeader
      eyebrow="Run the program"
      title="Saved groups"
      lede={<p>Every successful sorting attempt is saved automatically. Open its assignments and explanation report, or remove an attempt you no longer need.</p>}
      actions={<Link href="/coach" className="btn-primary">Form live groups with the Coach</Link>}
    />
    {runs.length === 0 ? <p className="card mt-10 px-6 py-5 text-ink-muted">No grouping attempts yet.</p> : <ol className="mt-10 space-y-4">
      {runs.map((run) => <li key={run.id} className="card p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0"><Link href={`/groups/${run.id}`} className="font-serif text-2xl tracking-tight text-ink hover:text-accent-deep">{run.method === "jev" ? "Jev" : "Claude Opus"} · {run.createdAt.toLocaleDateString("en-US", { dateStyle: "medium", timeZone: "America/New_York" })}</Link>
            <p className="mt-1 text-sm text-ink-muted">{run.attendees.length} attendees · {run.groups.length} {run.groups.length === 1 ? "group" : "groups"}{run.creatorName ? ` · ${run.creatorName}` : ""}</p>
            {run.report?.latecomer && <p className="mt-1 text-sm text-ink-muted">Latecomer: {run.report.latecomer.name} joined Group {run.report.latecomer.groupIndex + 1}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/groups/${run.id}`} className="btn-secondary">View report</Link>
            <Link href={`/groups/${run.id}#add-latecomer`} className="btn-secondary">Add latecomer</Link>
            <GroupRunControls id={run.id} showPrint={false} />
          </div>
        </div>
        <ol className="mt-4 space-y-1.5 rounded-md bg-surface px-4 py-3 text-sm text-ink-muted">{run.groups.map((group, i) => {
          const names = new Map(run.attendees.map((lead) => [lead.id, lead.name]));
          return <li key={i}><strong className="font-semibold text-ink">Group {i + 1}:</strong> {group.memberIds.map((id) => names.get(id) ?? "Unknown attendee").join(", ")}</li>;
        })}</ol>
      </li>)}
    </ol>}
  </div>;
}
