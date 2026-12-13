import { notFound } from "next/navigation";
import { requireUser } from "@/lib/current-user";
import { fmtDateShort } from "@/lib/format";
import { canViewCoachLearnings } from "@/lib/permissions";
import {
  getCoachLearnings,
  type CoachLearnings,
} from "@/server/coach-learnings-queries";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { StatTile } from "@/components/ui/stat-tile";

export const metadata = { title: "Coach learnings" };

function pct(rate: number | null): string {
  return rate === null ? "—" : `${Math.round(rate * 100)}%`;
}

function Stat({
  value,
  label,
  hint,
}: {
  value: string;
  label: string;
  hint?: string;
}) {
  return <StatTile value={value} label={label} note={hint} />;
}

function Corrections({ data }: { data: CoachLearnings }) {
  if (data.corrections.length === 0) {
    return (
      <p className="card px-6 py-5 text-sm text-ink-muted">
        Nothing corrected yet. Either the Coach is guessing well or nobody has
        taken a proposal through the form.
      </p>
    );
  }
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-hairline bg-surface text-left">
            <th className="eyebrow px-5 py-3">Field</th>
            <th className="eyebrow px-4 py-3">Overruled</th>
            <th className="eyebrow px-4 py-3">Left blank</th>
            <th className="eyebrow px-5 py-3">What changed</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {data.corrections.map((c) => (
            <tr key={c.field} className="align-top">
              <td className="px-5 py-3 font-medium text-ink">{c.label}</td>
              <td className="px-4 py-3 tabular-nums">
                {c.corrected + c.cleared || "—"}
              </td>
              <td className="px-4 py-3 tabular-nums text-ink-muted">
                {c.filled || "—"}
              </td>
              <td className="px-5 py-3 text-ink-muted">
                {c.examples.length === 0 ? (
                  <span className="text-ink-faint">—</span>
                ) : (
                  <ul className="space-y-0.5">
                    {c.examples.map((e, i) => (
                      <li key={i}>
                        <span className="line-through decoration-ink-faint">
                          {e.from}
                        </span>{" "}
                        → {e.to || <span className="text-ink-faint">removed</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function LearningsPage() {
  const user = await requireUser();
  if (!canViewCoachLearnings(user.role)) notFound();

  const data = await getCoachLearnings();
  const o = data.outcomes;

  return (
    <div>
      <PageHeader
        eyebrow="Run the program"
        title="Coach learnings"
        lede={
          <p>
            What the AI doors proposed over the last {data.windowDays} days,
            and what people did about it. <strong className="font-semibold text-ink">Admin-only.</strong>{" "}
            This page is deliberately aggregate: it reports which{" "}
            <em>fields</em> the Coach gets wrong and where the wizard loses
            people, never anyone&rsquo;s conversation. Dismiss reasons are the
            one exception — people write them knowing they come here, and the
            box says so.
          </p>
        }
      />

      {data.empty ? (
        <div className="card mt-10 max-w-xl p-8">
          <p className="font-serif text-2xl tracking-tight">
            Nothing to learn from yet.
          </p>
          <p className="mt-2 leading-relaxed text-ink-muted">
            This fills in as people use the Coach&rsquo;s intake wizard and the
            notes door. Come back after a handful of sessions — ten dismissals
            with reasons attached will teach more than any rate on this page.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              value={String(o.proposed)}
              label="Proposals put on screen"
              hint={`${o.saved} saved, ${o.dismissed} dismissed`}
            />
            <Stat
              value={pct(o.savedRate)}
              label="Reached a record"
              hint="Proposals that became a use case"
            />
            <Stat
              value={pct(o.cleanRate)}
              label="Saved untouched"
              hint="Of those saved, with no field changed"
            />
            <Stat
              value={String(o.walkedAway)}
              label="Left undecided"
              hint="Proposed, then neither saved nor dismissed"
            />
          </div>

          <Section
            className="mt-16"
            title="What the Coach gets wrong"
            description={
              <p className="text-sm leading-relaxed">
                Field by field, from proposals someone edited before saving.
                &ldquo;Overruled&rdquo; means it guessed and the human
                disagreed — the expensive kind, and the one worth changing the
                prompt over. &ldquo;Left blank&rdquo; means it declined to
                guess and the record ended up with a value anyway.
              </p>
            }
          >
            <Corrections data={data} />
          </Section>

          <Section
            className="mt-16"
            title="Where the wizard loses people"
            description={
              <p className="text-sm leading-relaxed">
                Intake conversations that got past a first exchange and still
                never reached a proposal, bucketed by the step the Coach was
                asking about when they stopped. Read off its own questions, not
                anyone&rsquo;s answers.
              </p>
            }
          >
            {data.dropOff.abandoned === 0 ? (
              <p className="card px-6 py-5 text-sm text-ink-muted">
                No abandoned intake conversations in this window
                {data.wizardChats > 0
                  ? ` — all ${data.wizardChats} reached a proposal.`
                  : "."}
              </p>
            ) : (
              <div className="card p-6">
                <ul className="space-y-3">
                  {data.dropOff.buckets.map((b) => (
                    <li key={b.step} className="flex items-center gap-3 text-sm">
                      <span className="w-56 shrink-0">
                        <span className="text-ink-faint">{b.step}.</span>{" "}
                        {b.label}
                      </span>
                      <span
                        className="h-2.5 rounded-full bg-accent"
                        style={{
                          width: `${Math.max(
                            4,
                            (b.count / data.dropOff.abandoned) * 60,
                          )}rem`,
                          maxWidth: "60%",
                        }}
                        aria-hidden
                      />
                      <span className="tabular-nums">{b.count}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 border-t border-hairline pt-4 text-sm text-ink-muted">
                  {`${data.dropOff.abandoned} abandoned of ${data.wizardChats} intake ${
                    data.wizardChats === 1 ? "conversation" : "conversations"
                  }${
                    data.dropOff.unattributed > 0
                      ? ` · ${data.dropOff.unattributed} stopped somewhere the questions don't identify`
                      : ""
                  }.`}
                </p>
              </div>
            )}
          </Section>

          <Section
            className="mt-16"
            title="Why people dismissed a proposal"
            description={
              <p className="text-sm leading-relaxed">
                In their words, newest first. The most useful thing on this
                page — go and ask them.
              </p>
            }
          >
            {data.dismissals.length === 0 ? (
              <p className="card px-6 py-5 text-sm text-ink-muted">
                No reasons given yet. The box is optional, so a dismissal
                without one still counts above.
              </p>
            ) : (
              <ul className="grid gap-4 md:grid-cols-2">
                {data.dismissals.map((d) => (
                  <li key={d.proposalRef} className="card p-5">
                    <blockquote className="border-l-2 border-accent pl-4 font-serif text-lg leading-relaxed text-ink">
                      {d.note}
                    </blockquote>
                    <p className="mt-3 text-sm text-ink-muted">
                      {d.personName} · {fmtDateShort(d.at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
