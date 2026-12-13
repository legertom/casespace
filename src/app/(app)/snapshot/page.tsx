import Link from "next/link";
import { requireUser } from "@/lib/current-user";
import { DEPARTMENT_LABELS } from "@/lib/domain";
import { fmtDate } from "@/lib/format";
import { fmtRoundHours } from "@/lib/showcase";
import {
  buildSnapshot,
  fmtAsOf,
  snapshotMarkdown,
  type SnapshotRow,
} from "@/lib/snapshot";
import { appOrigin } from "@/server/app-origin";
import { getSnapshotInputs } from "@/server/snapshot-queries";
import { PersonLinks } from "@/components/person-link";
import { ProgramNav } from "@/components/program/program-nav";
import { CopySnapshot } from "@/components/snapshot/copy-snapshot";
import { StatusBadge } from "@/components/status-badge";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { StatTile } from "@/components/ui/stat-tile";

export const metadata = { title: "Program snapshot" };

const linkCls = "text-sm font-medium text-accent-deep hover:underline";

/**
 * Every number the program has right now, and the same thing as one block
 * of text to copy. See docs/features/snapshot.md.
 */
export default async function SnapshotPage() {
  await requireUser();
  const [inputs, origin] = await Promise.all([
    getSnapshotInputs(),
    appOrigin(),
  ]);
  const s = buildSnapshot({ ...inputs, asOf: new Date() });
  const text = snapshotMarkdown(s, origin);
  const ready = s.readyToConfirm.length;

  return (
    <div>
      <PageHeader
        eyebrow="Program"
        title="Snapshot"
        lede={
          <>
            Every number the program has right now, on one page, and the same
            thing as one block of text for a slide deck, a doc, or an AI
            assistant that can&rsquo;t open CaseSpace.
          </>
        }
        actions={<CopySnapshot text={text} targetId="snapshot-text" />}
      />
      <div className="mt-8">
        <ProgramNav />
      </div>

      <p className="mt-8 max-w-3xl text-sm text-ink-muted">
        Taken{" "}
        <strong className="font-medium text-ink">{fmtAsOf(s.asOf)}</strong>.
        AI Leads are still adding results, so these numbers move. Reload and
        copy again before you use one.
      </p>

      <section
        aria-label="Headline numbers"
        className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatTile
          value={s.documented}
          of={s.targetDocumented}
          label="Documented"
          progress={Math.min(1, s.documented / s.targetDocumented)}
          note="Qualified or better, in the program"
        />
        <StatTile
          value={s.confirmed}
          of={s.targetConfirmed}
          label="Confirmed positive ROI"
          progress={Math.min(1, s.confirmed / s.targetConfirmed)}
          tone="highlight"
          note="Measured before and after, and confirmed by Kate"
        />
        <StatTile
          value={fmtRoundHours(s.hours)}
          label="Hours a year given back"
          tone="ink"
          note={`About. From the ${s.hoursCounted} confirmed ${s.hoursCounted === 1 ? "workflow that saves" : "workflows that save"} time.`}
        />
        <StatTile
          value={s.builders.length}
          label="People behind the work"
          tone="ink"
          note={`Across ${s.departments.length} departments, with ${s.leads.length} AI Leads`}
        />
      </section>

      <Section
        className="mt-16"
        title="Waiting on Kate"
        description={
          ready > 0 ? (
            <>
              If Kate confirmed the {ready} ready{" "}
              {ready === 1 ? "record" : "records"} today, it would be{" "}
              {s.ifReadyConfirmed.confirmed} of {s.targetConfirmed}, and about{" "}
              {fmtRoundHours(s.ifReadyConfirmed.hours)} hours a year.
              Arithmetic, not a forecast: it&rsquo;s her call.
            </>
          ) : (
            "Nothing is ready to confirm right now."
          )
        }
        action={
          <Link href="/use-cases?status=ready" className={linkCls}>
            Ready to confirm, in the casebook
          </Link>
        }
      >
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Group
            title="Ready to confirm"
            hint="Every ROI checklist item is done."
            rows={s.readyToConfirm}
          />
          <Group
            title="Numbers in, checklist still open"
            hint="Kate can confirm these too: open items warn her, never block."
            rows={s.numbersIn}
            detail={(r) => `Still open: ${r.gaps.join("; ")}`}
          />
          <Group
            title="Measured before Launched"
            hint="The owner moves these to Launched before they can count."
            rows={s.measuredEarly}
          />
        </div>
      </Section>

      <Section
        className="mt-16"
        title="Every confirmed win"
        description="Newest first. Hours are the measured before-and-after, rounded."
      >
        <div className="card mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-hairline bg-surface text-left">
                  <th className="eyebrow px-5 py-3">Workflow</th>
                  <th className="eyebrow px-5 py-3">Built by</th>
                  <th className="eyebrow px-5 py-3 text-right">Hours a year</th>
                  <th className="eyebrow px-5 py-3">Before → after</th>
                  <th className="eyebrow px-5 py-3">Confirmed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {s.confirmedWins.map((r) => (
                  <tr key={r.id} className="align-top text-ink">
                    <td className="px-5 py-3">
                      {r.department && (
                        <span className="block text-xs text-ink-faint">
                          {DEPARTMENT_LABELS[r.department]}
                        </span>
                      )}
                      <Link
                        href={`/use-cases/${r.id}`}
                        className="font-medium hover:text-accent"
                      >
                        {r.title}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <PersonLinks people={r.people} />
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">
                      {r.hoursPerYear != null
                        ? fmtRoundHours(r.hoursPerYear)
                        : "—"}
                    </td>
                    <td className="px-5 py-3 text-ink-muted">
                      {r.beforeAfter ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-ink-muted">
                      {r.roiConfirmedAt ? fmtDate(r.roiConfirmedAt) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section
        className="mt-16"
        title="Qualified, ROI on the way"
        description={
          <>
            Documented, and not yet confirmed. Behind them,{" "}
            {s.beforeQualified.length} more are on their way to the Qualified
            gate
            {s.communityTotal > 0 &&
              `, and ${s.communityTotal} community ${s.communityTotal === 1 ? "submission sits" : "submissions sit"} outside the counts`}
            .
          </>
        }
        action={
          <Link href="/dashboard" className={linkCls}>
            The pipeline, on Overview
          </Link>
        }
      >
        <ul className="card mt-6 divide-y divide-hairline px-5">
          {s.qualifiedNotConfirmed.map((r) => (
            <RecordLine
              key={r.id}
              r={r}
              detail={
                r.gaps.length
                  ? `Still open: ${r.gaps.join("; ")}`
                  : "Nothing open on the ROI checklist."
              }
            />
          ))}
        </ul>
      </Section>

      <Section
        className="mt-16"
        title="The text the button copies"
        description="Everything above and more: each record's story, the pipeline, the AI Leads, and links to photos, written for a reader who can't click through."
      >
        <details id="snapshot-text" className="card mt-6">
          <summary className="cursor-pointer px-5 py-4 text-sm font-medium text-ink">
            Show the text
          </summary>
          <pre className="max-h-[40rem] overflow-auto whitespace-pre-wrap border-t border-hairline px-5 py-4 font-mono text-xs leading-relaxed text-ink">
            {text}
          </pre>
        </details>
      </Section>
    </div>
  );
}

function Group({
  title,
  hint,
  rows,
  detail,
}: {
  title: string;
  hint: string;
  rows: SnapshotRow[];
  detail?: (r: SnapshotRow) => string;
}) {
  return (
    <div className="card px-5 py-4">
      <h3 className="font-medium text-ink">
        {title} <span className="tabular-nums text-ink-faint">· {rows.length}</span>
      </h3>
      <p className="mt-1 text-xs text-ink-muted">{hint}</p>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-ink-faint">None right now.</p>
      ) : (
        <ul className="mt-2 divide-y divide-hairline">
          {rows.map((r) => (
            <RecordLine key={r.id} r={r} detail={detail?.(r)} />
          ))}
        </ul>
      )}
    </div>
  );
}

function RecordLine({ r, detail }: { r: SnapshotRow; detail?: string }) {
  return (
    <li className="py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Link
          href={`/use-cases/${r.id}`}
          className="font-medium text-ink hover:text-accent"
        >
          {r.title}
        </Link>
        <StatusBadge status={r.status} />
      </div>
      <p className="mt-1 text-sm text-ink-muted">
        <PersonLinks people={r.people} empty="Nobody credited yet" />
        {r.department && <> · {DEPARTMENT_LABELS[r.department]}</>}
        {r.hoursPerYear != null && (
          <> · about {fmtRoundHours(r.hoursPerYear)} hours a year</>
        )}
      </p>
      {detail && <p className="mt-1 text-xs text-ink-faint">{detail}</p>}
    </li>
  );
}
