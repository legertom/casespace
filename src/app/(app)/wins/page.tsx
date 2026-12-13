import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/current-user";
import { DEPARTMENT_LABELS, TARGET_ROI, etDateString } from "@/lib/domain";
import { fmtDate, listNames } from "@/lib/format";
import { canViewWins } from "@/lib/permissions";
import { getWins, type WinRow } from "@/server/wins-queries";
import { CopyWins } from "@/components/wins/copy-wins";
import { PageHeader } from "@/components/ui/page-header";

export const metadata = { title: "Wins" };

function winMeta(w: WinRow): string {
  return [
    w.department ? DEPARTMENT_LABELS[w.department] : null,
    w.teamName,
    w.authors.length ? `by ${listNames(w.authors)}` : null,
    w.ownerName ? `owner ${w.ownerName}` : null,
    w.eltOrgName ? `counts toward ${w.eltOrgName}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** The whole page as one markdown document — the EOY roll-up in a paste. */
function toMarkdown(wins: WinRow[], asOf: string): string {
  const lines = [
    `# Confirmed wins — ${wins.length} of ${TARGET_ROI}`,
    "",
    `As of ${asOf}. Each entry carries the annual-ROI note recorded at confirmation.`,
  ];
  for (const w of wins) {
    lines.push("", `## ${w.title}`, "");
    lines.push(
      `- **Confirmed:** ${w.confirmedAt ? fmtDate(w.confirmedAt) : "date not recorded"}${w.confirmedByName ? ` by ${w.confirmedByName}` : ""}`,
    );
    const meta = winMeta(w);
    if (meta) lines.push(`- **Who and where:** ${meta}`);
    lines.push(
      `- **Annual ROI:** ${w.annualRoiNote ?? "no confirmation note on record"}`,
    );
    if (w.netImpactStatement) {
      lines.push(`- **Net impact:** ${w.netImpactStatement}`);
    }
  }
  return lines.join("\n");
}

export default async function WinsPage() {
  const user = await requireUser();
  if (!canViewWins(user.role)) notFound();

  const wins = await getWins();
  const asOf = etDateString(new Date());

  return (
    <div>
      <PageHeader
        eyebrow="Run the program"
        title="Wins"
        lede={
          <p>
            Every workflow confirmed at positive ROI, with the annual-ROI note
            recorded at confirmation — the raw material for the end-of-year
            report. This page is admin-only: confirmation notes may carry
            dollars, and dollars stay off open surfaces.
          </p>
        }
        actions={
          wins.length > 0 ? (
            <CopyWins markdown={toMarkdown(wins, asOf)} />
          ) : undefined
        }
      />

      <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-4 rounded-2xl bg-highlight-wash px-6 py-6 md:px-8">
        <p className="flex items-baseline gap-2 font-serif text-5xl leading-none tracking-tight tabular-nums text-ink">
          {wins.length}
          <span className="font-sans text-lg tracking-normal text-highlight-deep">
            of {TARGET_ROI} confirmed
          </span>
        </p>
        <div
          role="presentation"
          className="h-1.5 min-w-40 flex-1 overflow-hidden rounded-full bg-highlight/20"
        >
          <div
            className="h-full rounded-full bg-highlight"
            style={{
              width: `${Math.min(1, wins.length / TARGET_ROI) * 100}%`,
            }}
          />
        </div>
      </div>

      {wins.length === 0 ? (
        <div className="card mt-8 max-w-xl p-8">
          <p className="font-serif text-2xl tracking-tight">
            No confirmed wins yet.
          </p>
          <p className="mt-2 leading-relaxed text-ink-muted">
            When a Qualified record&rsquo;s ROI is measured and positive, move
            it to Confirmed Positive ROI from its record page. The required
            annual-ROI note lands here.
          </p>
        </div>
      ) : (
        <ul className="mt-8 space-y-5">
          {wins.map((w) => (
            <li key={w.id} className="card p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <Link
                  href={`/use-cases/${w.id}`}
                  className="font-serif text-2xl leading-snug tracking-tight text-ink hover:text-accent-deep"
                >
                  {w.title}
                </Link>
                <span className="text-sm text-ink-faint">
                  Confirmed {w.confirmedAt ? fmtDate(w.confirmedAt) : "—"}
                  {w.confirmedByName ? ` · ${w.confirmedByName}` : ""}
                </span>
              </div>
              {winMeta(w) && (
                <p className="mt-1.5 text-sm text-ink-muted">{winMeta(w)}</p>
              )}
              <div className="mt-4 rounded-r-md border-l-2 border-st-confirmed bg-highlight-wash/60 px-4 py-3">
                <p className="eyebrow text-highlight-deep">Recorded at confirmation</p>
                <blockquote className="mt-1 text-sm leading-relaxed text-ink">
                  {w.annualRoiNote ?? (
                    <span className="text-ink-muted">
                      No confirmation note on record.
                    </span>
                  )}
                </blockquote>
              </div>
              {w.netImpactStatement && (
                <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                  <span className="font-medium text-ink">Net impact:</span>{" "}
                  {w.netImpactStatement}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
