import { requireUser } from "@/lib/current-user";
import { TARGET_DOCUMENTED, TARGET_ROI } from "@/lib/domain";
import { fmtDate } from "@/lib/format";
import { canViewPulse } from "@/lib/permissions";
import { getProgramCounts } from "@/server/dashboard-queries";
import { getPulseSeries } from "@/server/goals-queries";
import { PulseChart } from "@/components/goals/pulse-chart";
import { SnapshotForm } from "@/components/goals/snapshot-form";
import { ProgramNav } from "@/components/program/program-nav";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { StatTile } from "@/components/ui/stat-tile";

export const metadata = { title: "Goals & trends" };

export default async function GoalsPage() {
  const user = await requireUser();
  const showPulse = canViewPulse(user.role);
  const [counts, pulse] = await Promise.all([
    getProgramCounts(),
    showPulse ? getPulseSeries() : Promise.resolve([]),
  ]);
  return (
    <div>
      <PageHeader
        eyebrow="Program"
        title={showPulse ? <>Goals &amp; adoption trends</> : "Goals"}
        lede={
          <>
            The two count goals compute live from the casebook.
            {showPulse &&
              " The three pulse metrics come from the survey — admins record each new reading, and the history stays."}
          </>
        }
      />
      <div className="mt-8">
        <ProgramNav />
      </div>

      <section
        aria-label="Count goals"
        className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        {[
          {
            label: "Documented use cases (Qualified or better)",
            actual: counts.documented,
            target: TARGET_DOCUMENTED,
            tone: "accent" as const,
          },
          {
            label: "Quantified positive ROI (Confirmed)",
            actual: counts.confirmedRoi,
            target: TARGET_ROI,
            tone: "highlight" as const,
          },
        ].map((g) => (
          <StatTile
            key={g.label}
            label={g.label}
            value={g.actual}
            of={g.target}
            progress={g.actual / g.target}
            tone={g.tone}
          />
        ))}
      </section>

      {showPulse && (
        <section aria-label="Pulse metrics" className="mt-16">
          <Section eyebrow="From the pulse survey" title="Adoption trends">
            <div className="space-y-6">
              {pulse.map((m) => (
                <article key={m.key} className="card overflow-hidden">
                  <div className="p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
                      <h3 className="font-serif text-xl tracking-tight text-ink">
                        {m.label}
                      </h3>
                      <p className="text-sm tabular-nums text-ink-muted">
                        {m.baselineValue}
                        {m.unit} in June
                        {m.latest && m.latest.date !== m.baselineDate
                          ? ` · now ${m.latest.value}${m.unit}`
                          : ""}{" "}
                        · target {m.targetValue}
                        {m.unit} in December
                      </p>
                    </div>
                    <div className="mt-5">
                      <PulseChart
                        points={m.points}
                        targetValue={m.targetValue}
                        unit={m.unit}
                        label={m.label}
                      />
                    </div>
                    {m.points.length > 0 && (
                      <details className="mt-4">
                        <summary className="cursor-pointer text-sm font-medium text-accent-deep hover:underline">
                          Readings as a table
                        </summary>
                        <table className="mt-3 text-sm">
                          <thead>
                            <tr className="text-left">
                              <th className="eyebrow py-1.5 pr-10">Date</th>
                              <th className="eyebrow py-1.5">Value</th>
                            </tr>
                          </thead>
                          <tbody>
                            {m.points.map((p) => (
                              <tr key={p.date} className="border-t border-hairline">
                                <td className="py-1.5 pr-10">{fmtDate(p.date)}</td>
                                <td className="py-1.5 tabular-nums">
                                  {p.value}
                                  {m.unit}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </details>
                    )}
                  </div>
                  {user.role === "admin" && (
                    <div className="border-t border-hairline bg-surface px-6 py-4">
                      <SnapshotForm metricKey={m.key} />
                    </div>
                  )}
                </article>
              ))}
            </div>
          </Section>
        </section>
      )}
    </div>
  );
}
