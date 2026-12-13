import Link from "next/link";
import { formatMeetingRunDate, type MeetingReport } from "@/lib/ai/meeting-breakouts";

export interface SavedGroupRun {
  id: string;
  method: "jev" | "opus";
  attendees: { id: string; name: string }[];
  groups: { memberIds: string[]; rationale?: string }[];
  report: MeetingReport;
  createdAt: Date;
  creatorName: string | null;
}

export function GroupReport({ run }: { run: SavedGroupRun }) {
  const names = new Map(run.attendees.map((lead) => [lead.id, lead.name]));
  return (
    <article className="card space-y-8 p-6 md:p-8 print:border-0 print:p-0 print:shadow-none">
      <header>
        <p className="eyebrow text-accent">AI Leads sorting report</p>
        <h1 className="mt-2 font-serif text-4xl leading-[1.1] tracking-tight text-ink">Live meeting groups</h1>
        <p className="mt-3 text-sm text-ink-muted">
          {formatMeetingRunDate(run.createdAt)} · {run.report.latecomer ? `Updated from ${run.method === "jev" ? "Jev" : "Claude Opus"} groups` : run.method === "jev" ? "Jev selected the groups" : "Claude Opus formed the groups"} · {run.attendees.length} attendees
          {run.creatorName ? ` · Run by ${run.creatorName}` : ""}
        </p>
        {run.report.latecomer && <p className="mt-4 rounded-md bg-wash px-4 py-3 text-sm text-ink-muted print:bg-transparent print:p-0">
          {run.report.latecomer.name} joined Group {run.report.latecomer.groupIndex + 1} after the original assignment. Everyone else stayed in their group. <Link href={`/groups/${run.report.latecomer.sourceRunId}`} className="text-accent-deep underline underline-offset-2 print:hidden">View previous report</Link>
        </p>}
      </header>
      <section>
        <h2 className="font-serif text-2xl tracking-tight text-ink">How the groups were formed</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{run.report.summary}</p>
      </section>
      <div className="space-y-5">
        {run.groups.map((group, i) => {
          const explanation = run.report.groups[i];
          return (
            <section key={i} className="rounded-lg border border-hairline bg-surface p-5 print:break-inside-avoid print:bg-transparent">
              <h2 className="font-serif text-2xl tracking-tight text-ink">Group {i + 1}</h2>
              <p className="mt-1 font-medium text-ink">{group.memberIds.map((id) => names.get(id) ?? "Unknown attendee").join(", ")}</p>
              {explanation && <div className="mt-4 space-y-4 border-t border-hairline pt-4 text-sm leading-relaxed">
                <div><h3 className="font-semibold text-ink">Possible commonality</h3><p className="text-ink-muted">{explanation.commonality}</p></div>
                <div><h3 className="font-semibold text-ink">Why this mix</h3><p className="whitespace-pre-line text-ink-muted">{explanation.reasoning}</p></div>
                <div><h3 className="font-semibold text-ink">Recorded use-case evidence</h3>
                  {explanation.evidence.length ? <ul className="list-disc pl-5 text-ink-muted">{explanation.evidence.map((title, j) => <li key={j}>{title}</li>)}</ul> : <p className="text-ink-muted">No specific case title supports a shared thread yet.</p>}
                </div>
                <div><h3 className="font-semibold text-ink">Start the discussion</h3><p className="text-ink-muted">{explanation.discussionPrompt}</p></div>
              </div>}
            </section>
          );
        })}
      </div>
      <section className="border-t border-hairline pt-6 text-sm">
        <h2 className="eyebrow">Meeting exercise</h2>
        <p className="mt-2 text-ink-muted">First, find what your work has in common. Then give each person a turn to share the obstacle they brought. Choose one next step together.</p>
        <p className="mt-3 text-xs text-ink-faint">{run.report.limitation}</p>
      </section>
      <p className="text-sm text-ink-faint print:hidden"><Link href="/groups" className="text-accent-deep underline underline-offset-2">All saved attempts</Link></p>
    </article>
  );
}
