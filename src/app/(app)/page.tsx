import Link from "next/link";
import { requireUser } from "@/lib/current-user";
import { identityForUser } from "@/server/identity";
import { listUseCases } from "@/server/use-case-queries";
import { getProgramCounts } from "@/server/dashboard-queries";
import { getFeaturedIds, getShowcaseRecords } from "@/server/showcase-queries";
import { CommunityBadge, StatusBadge } from "@/components/status-badge";
import { canCreateUseCase, canManageProgram } from "@/lib/permissions";
import {
  DEPARTMENT_LABELS,
  TARGET_DOCUMENTED,
  TARGET_ROI,
} from "@/lib/domain";
import {
  departmentsAtWork,
  documentedRecords,
  fmtRoundHours,
  hoursGivenBack,
  orderFeatured,
  peopleBehind,
} from "@/lib/showcase";
import {
  FeatureCard,
  PeopleWall,
  WinCard,
} from "@/components/showcase/showcase-cards";
import { Orbit } from "@/components/ui/orbit";
import { Section } from "@/components/ui/section";

/**
 * The showcase: what Clever has built with AI, who built it, and the time
 * it gives back. The operations view — pipeline, ELT owners, coverage, what
 * needs attention — lives at /dashboard (Program). See docs/features/home.md.
 */
export default async function Home() {
  const user = await requireUser();
  const canLog = canCreateUseCase(user.role);
  const isAdmin = canManageProgram(user.role);

  const [records, featuredIds, counts] = await Promise.all([
    getShowcaseRecords(),
    getFeaturedIds(),
    getProgramCounts(),
  ]);

  const documented = documentedRecords(records);
  const confirmed = records
    .filter((r) => r.inProgram && r.status === "confirmed_positive_roi")
    .sort(
      (a, b) =>
        (b.roiConfirmedAt?.getTime() ?? 0) - (a.roiConfirmedAt?.getTime() ?? 0),
    );
  const featured = orderFeatured(featuredIds, records);
  const featuredIdSet = new Set(featured.map((r) => r.id));
  const moreWins = confirmed.filter((r) => !featuredIdSet.has(r.id));
  const { hours, counted } = hoursGivenBack(records);
  const people = peopleBehind(documented);
  const departments = departmentsAtWork(documented);
  const maxDept = Math.max(1, ...departments.map((d) => d.documented));

  const building =
    counts.byStatus.approved_by_fl + counts.byStatus.under_construction;
  const testing = counts.byStatus.in_testing + counts.byStatus.launched;

  // Your own records, for anyone who can log one; admins run the program
  // from /dashboard and skip the fetch. Deliberately unscoped by program:
  // your own community submission shows up here like anything else.
  const mine =
    user.role === "admin" || !canLog
      ? []
      : await listUseCases({ mine: await identityForUser(user) });

  return (
    <div className="space-y-20 md:space-y-24">
      {/* Hero */}
      <section
        aria-labelledby="hero-title"
        className="relative overflow-hidden rounded-3xl bg-wash px-6 py-12 md:px-12 md:py-16"
      >
        <Orbit className="pointer-events-none absolute -right-40 top-1/2 hidden w-[46rem] -translate-y-1/3 opacity-80 lg:block" />
        <div className="relative max-w-2xl">
          <p className="eyebrow text-accent-deep">
            Clever · AI Enablement · H2 2026
          </p>
          <h1
            id="hero-title"
            className="mt-4 font-serif text-4xl leading-[1.08] tracking-tight text-ink md:text-6xl"
          >
            <span className="tabular-nums">{counts.documented}</span> AI{" "}
            {counts.documented === 1 ? "workflow" : "workflows"} documented.{" "}
            <span className="underline decoration-highlight decoration-[3px] underline-offset-[0.18em] [text-decoration-skip-ink:none]">
              <span className="tabular-nums">{counts.confirmedRoi}</span> with
              confirmed positive ROI.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-muted">
            Built by {people.length} {people.length === 1 ? "person" : "people"}{" "}
            across {departments.length}{" "}
            {departments.length === 1 ? "department" : "departments"}
            {hours > 0 && (
              <>
                , giving back about{" "}
                <strong className="font-semibold text-ink">
                  {fmtRoundHours(hours)} hours a year
                </strong>
              </>
            )}
            .
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/use-cases" className="btn-primary">
              Explore the use cases
            </Link>
            {canLog && (
              <Link href="/use-cases/new" className="btn-secondary">
                Log a use case
              </Link>
            )}
          </div>

          <div className="mt-10 grid max-w-lg grid-cols-1 gap-5 border-t border-hairline-strong/60 pt-6 sm:grid-cols-2 sm:gap-6">
            <GoalBar
              label="Documented"
              value={counts.documented}
              target={TARGET_DOCUMENTED}
              tone="accent"
            />
            <GoalBar
              label="Confirmed ROI"
              value={counts.confirmedRoi}
              target={TARGET_ROI}
              tone="highlight"
            />
            <p className="col-span-2 -mt-2 text-xs text-ink-muted">
              The program&rsquo;s goal by December 31.{" "}
              {hours > 0 && (
                <>
                  Hours are the measured before-and-after of the {counted}{" "}
                  confirmed {counted === 1 ? "workflow" : "workflows"} that
                  save time.
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Spotlight */}
      {featured.length > 0 ? (
        <Section
          eyebrow="In the spotlight"
          title="Work worth knowing about"
          description="A few of the workflows changing how Clever works, told by what they do and what changed."
        >
          <div className="grid gap-6 md:grid-cols-2">
            {featured.map((r, i) => (
              <FeatureCard key={r.id} r={r} wide={i === 0} />
            ))}
          </div>
        </Section>
      ) : (
        isAdmin && (
          <div className="rounded-lg border border-dashed border-hairline-strong p-6 text-sm text-ink-muted">
            <p className="font-medium text-ink">Nothing featured yet.</p>
            <p className="mt-1">
              Feature up to six records from the Program box on each
              record&rsquo;s page. They appear here in the order you pick them.
            </p>
          </div>
        )
      )}

      {/* Confirmed wins */}
      {moreWins.length > 0 && (
        <Section
          eyebrow="Confirmed positive ROI"
          title={featured.length > 0 ? "More confirmed wins" : "Confirmed wins"}
          description="Each one measured before and after, and confirmed by the program."
          action={
            <Link
              href="/use-cases?status=confirmed_positive_roi"
              className="font-medium text-accent-deep hover:underline"
            >
              See them in the casebook →
            </Link>
          }
        >
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {moreWins.map((r) => (
              <WinCard key={r.id} r={r} />
            ))}
          </div>
        </Section>
      )}

      {/* Departments */}
      {departments.length > 0 && (
        <Section
          eyebrow="Across Clever"
          title="Where AI is working"
          description="Documented workflows by department. The warm part of each bar is ROI+: workflows with confirmed positive ROI."
        >
          <ul className="card divide-y divide-hairline">
            {departments.map((d) => (
              <li key={d.department}>
                <Link
                  href={`/use-cases?department=${d.department}`}
                  className="grid grid-cols-[9rem_1fr_auto] items-center gap-4 px-5 py-3.5 hover:bg-surface sm:grid-cols-[12rem_1fr_auto]"
                >
                  <span className="text-sm font-medium text-ink">
                    {DEPARTMENT_LABELS[d.department]}
                  </span>
                  <span className="flex h-2.5 overflow-hidden rounded-full bg-wash">
                    <span
                      className="h-full bg-highlight"
                      style={{ width: `${(d.confirmed / maxDept) * 100}%` }}
                    />
                    <span
                      className="h-full bg-accent"
                      style={{
                        width: `${((d.documented - d.confirmed) / maxDept) * 100}%`,
                      }}
                    />
                  </span>
                  <span className="w-28 text-right text-sm tabular-nums text-ink-muted">
                    {d.documented} documented
                    {d.confirmed > 0 && (
                      <span className="block text-xs text-highlight-deep">
                        {d.confirmed} ROI+
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* People */}
      {people.length > 0 && (
        <Section
          eyebrow="The people behind it"
          title="Built by people across Clever"
          description="Everyone credited on a documented workflow, alphabetically."
        >
          <PeopleWall people={people} />
        </Section>
      )}

      {/* What's coming */}
      <Section
        eyebrow="On the way"
        title="What's coming"
        description="Workflows logged and moving toward documented."
        action={
          <Link
            href="/dashboard"
            className="font-medium text-accent-deep hover:underline"
          >
            See the whole program →
          </Link>
        }
      >
        <div className="grid gap-5 sm:grid-cols-3">
          <ComingTile n={testing} label="In testing or launched" href="/use-cases?status=in_testing" />
          <ComingTile n={building} label="Approved or being built" href="/use-cases?status=under_construction" />
          <ComingTile n={counts.byStatus.in_discovery} label="In discovery" href="/use-cases?status=in_discovery" />
        </div>
      </Section>

      {/* Yours */}
      {canLog && user.role !== "admin" && (
        <Section
          title={`Your use cases, ${user.name.split(" ")[0]}`}
          action={
            mine.length > 0 ? (
              <Link href="/use-cases?mine=1" className="font-medium text-accent-deep hover:underline">
                All of yours →
              </Link>
            ) : undefined
          }
        >
          {mine.length === 0 ? (
            <p className="max-w-md text-ink-muted">
              Nothing credits you yet. Built something with AI, however small?{" "}
              <Link
                href="/use-cases/new"
                className="font-medium text-accent-deep underline underline-offset-2"
              >
                Log it in five minutes.
              </Link>
            </p>
          ) : (
            <ul className="card divide-y divide-hairline">
              {mine.slice(0, 8).map((uc) => (
                <li key={uc.id}>
                  <Link
                    href={`/use-cases/${uc.id}`}
                    className="flex items-center justify-between gap-6 px-5 py-3.5 hover:bg-surface"
                  >
                    <span className="truncate font-serif text-lg">{uc.title}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      {!uc.inProgram && <CommunityBadge />}
                      <StatusBadge status={uc.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}

      {/* Call to action */}
      {canLog && (
        <section className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-ink px-8 py-10 text-paper md:px-12">
          <div>
            <h2 className="font-serif text-3xl tracking-tight">
              Built something with AI?
            </h2>
            <p className="mt-2 max-w-lg text-paper/80">
              However small. Log it in five minutes — the Coach can fill in
              the form from a conversation or your notes.
            </p>
          </div>
          <Link
            href="/use-cases/new"
            className="inline-flex items-center rounded-md bg-paper px-5 py-2.5 text-sm font-semibold text-ink hover:bg-wash"
          >
            Log a use case
          </Link>
        </section>
      )}
    </div>
  );
}

function GoalBar({
  label,
  value,
  target,
  tone,
}: {
  label: string;
  value: number;
  target: number;
  tone: "accent" | "highlight";
}) {
  const pct = Math.min(1, value / target) * 100;
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-ink">{label}</span>
        <span className="shrink-0 tabular-nums text-ink-muted">
          {value} of {target}
        </span>
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper">
        <div
          className={`h-full rounded-full ${tone === "highlight" ? "bg-highlight" : "bg-accent"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function ComingTile({
  n,
  label,
  href,
}: {
  n: number;
  label: string;
  href: string;
}) {
  return (
    <Link href={href} className="card block p-6 transition-shadow hover:shadow-lift">
      <p className="font-serif text-4xl leading-none tabular-nums text-ink">{n}</p>
      <p className="mt-2 text-sm text-ink-muted">{label}</p>
    </Link>
  );
}
