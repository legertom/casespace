import Link from "next/link";
import {
  DEPARTMENT_LABELS,
  STATUS_DESCRIPTIONS,
  STATUS_LABELS,
  STATUS_SHORT_LABELS,
  TARGET_DOCUMENTED,
  TARGET_ROI,
  targetSumWarning,
} from "@/lib/domain";
import { fmtDateShort } from "@/lib/format";
import { getCurrentUser } from "@/lib/current-user";
import { parsePipelineChart } from "@/lib/pipeline-chart";
import { PIPELINE_RAMP } from "@/lib/pipeline-ramp";
import { maxRankDepth, queueRanks } from "@/lib/platform-queue";
import { PipelineConversion } from "./pipeline-conversion";
import { PipelineSwitcher } from "./pipeline-switcher";
import {
  getAttentionFlags,
  getCommunitySubmissions,
  getEltProgress,
  getMovement,
  getProgramCounts,
  getTeamCoverage,
  type EltProgressRow,
} from "@/server/dashboard-queries";
import { canManageProgram } from "@/lib/permissions";
import { STATUSES, type UcStatus } from "@/lib/domain";
import { PersonLinks } from "@/components/person-link";
import { Section } from "@/components/ui/section";

/**
 * Platform-queue geometry, in viewBox units. A figure is the same size at
 * every station — a bigger crowd stands deeper, never smaller — so one
 * record looks like one record wherever it is in the pipeline.
 */
const QUEUE = {
  perRank: 8,
  pitch: 8.5,
  bodyW: 4.2,
  bodyH: 7,
  headR: 2.8,
  headDy: 9.6,
  rowGap: 6.4,
} as const;

const VIEW_W = 600;
const TRACK_Y = 30;
const SLOT = (VIEW_W - 40) / 7;

/** Sub-pixel wobble so a rank reads as people and not as a picket fence.
 *  Deterministic — a seeded jitter would differ between server and client. */
function wobble(stage: number, rank: number, i: number): number {
  return (((stage * 7 + rank * 13 + i * 5) % 5) - 2) * 0.3;
}

/**
 * The pipeline as a transit line: one station per status, and one standing
 * figure for every record waiting there now. Nothing here encodes how far
 * work got — only where it is sitting.
 */
function PipelineQueues({ byStatus }: { byStatus: Record<UcStatus, number> }) {
  const depth = maxRankDepth(
    STATUSES.map((s) => byStatus[s]),
    QUEUE.perRank,
  );
  const platformY = 60.6 + (depth - 1) * QUEUE.rowGap;
  // Below the stage labels, the caption line a hovered stage writes.
  const captionY = platformY + 64;
  const height = captionY + 8;

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${VIEW_W} ${height}`}
        className="w-full min-w-[560px]"
        aria-hidden={false}
      >
        <line
          x1={14}
          y1={TRACK_Y}
          x2={VIEW_W - 14}
          y2={TRACK_Y}
          strokeWidth={8}
          strokeLinecap="round"
          className="stroke-ink"
        />
        {/* The Qualified gate: only an admin moves a record across this line. */}
        <line
          x1={20 + SLOT * STATUSES.indexOf("qualified")}
          y1={12}
          x2={20 + SLOT * STATUSES.indexOf("qualified")}
          y2={platformY + 46}
          strokeWidth={1.25}
          strokeDasharray="5 4"
          className="stroke-ink-faint"
        />
        {STATUSES.map((s, i) => {
          const n = byStatus[s];
          const cx = 20 + SLOT * i + SLOT / 2;
          const ranks = queueRanks(n, QUEUE.perRank);
          return (
            <Link
              key={s}
              href={`/use-cases?status=${s}`}
              className="group"
              aria-label={`${STATUS_LABELS[s]} — ${STATUS_DESCRIPTIONS[s]} ${n} ${
                n === 1 ? "use case" : "use cases"
              }`}
            >
              {/* What this stage means, written into the caption line every
                  stage shares at the foot of the chart. All seven sit at the
                  same spot and only the hovered one is opaque, so the reveal
                  is instant and needs no state — unlike the OS tooltip this
                  replaced, which waited a second and covered the chart.
                  pointer-events-none keeps the six invisible ones from
                  catching a mouse that is nowhere near their column. */}
              <text
                x={VIEW_W / 2}
                y={captionY}
                fontSize={12}
                textAnchor="middle"
                className="pointer-events-none fill-ink opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {`${STATUS_LABELS[s]} — ${STATUS_DESCRIPTIONS[s]}`}
              </text>
              {/* Whole column is the hit target; the marks are too thin to aim
                  at. Inset so neighbouring columns don't share an edge on
                  hover, and run past the label so descenders clear it. */}
              <rect
                x={cx - SLOT / 2 + 3}
                y={10}
                width={SLOT - 6}
                height={platformY + 40}
                rx={6}
                className="fill-transparent group-hover:fill-accent-wash"
              />
              <line
                x1={cx}
                y1={TRACK_Y + 7}
                x2={cx}
                y2={platformY - 1}
                strokeWidth={1}
                className="stroke-hairline-strong"
              />
              {ranks
                .map((inRank, r) => ({ inRank, r }))
                .reverse()
                .map(({ inRank, r }) => {
                  const feetY = platformY - r * QUEUE.rowGap;
                  const rowX =
                    cx -
                    ((inRank - 1) * QUEUE.pitch) / 2 +
                    (r % 2 ? QUEUE.pitch / 4 : -QUEUE.pitch / 4);
                  return (
                    <g key={r}>
                      {Array.from({ length: inRank }, (_, j) => {
                        const x = rowX + j * QUEUE.pitch + wobble(i, r, j);
                        return (
                          <g key={j}>
                            <rect
                              x={x - QUEUE.bodyW / 2}
                              y={feetY - QUEUE.bodyH}
                              width={QUEUE.bodyW}
                              height={QUEUE.bodyH}
                              rx={QUEUE.bodyW / 2}
                              fill={PIPELINE_RAMP[s]}
                              strokeWidth={0.85}
                              className="stroke-paper"
                            />
                            <circle
                              cx={x}
                              cy={feetY - QUEUE.headDy}
                              r={QUEUE.headR}
                              fill={PIPELINE_RAMP[s]}
                              strokeWidth={0.85}
                              className="stroke-paper"
                            />
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              <rect
                x={cx - SLOT / 2 + 7}
                y={platformY}
                width={SLOT - 14}
                height={2.5}
                rx={1.25}
                className="fill-hairline-strong"
              />
              <circle
                cx={cx}
                cy={TRACK_Y}
                r={7}
                stroke={PIPELINE_RAMP[s]}
                strokeWidth={3.5}
                className="fill-paper"
              />
              <text
                x={cx}
                y={platformY + 24}
                fontSize={15}
                fontWeight={500}
                textAnchor="middle"
                className={`tabular-nums ${n ? "fill-ink" : "fill-ink-faint"}`}
              >
                {n}
              </text>
              <text
                x={cx}
                y={platformY + 40}
                fontSize={10.5}
                textAnchor="middle"
                className="fill-ink-muted group-hover:fill-ink"
              >
                {STATUS_SHORT_LABELS[s]}
              </text>
            </Link>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * What each stage means, for the queues drawing above — whose stations are a
 * column each and have nowhere to print a sentence. The funnel needs no key:
 * it says the same thing on every row.
 *
 * Columns rather than a grid: multicol flows the stages down one column and on
 * to the next, so they read in pipeline order at their natural heights. A grid
 * would equalise each row against the tallest cell in it and leave the short
 * stages floating.
 */
function StageKey() {
  return (
    <ul className="mt-6 border-t border-hairline pt-5 text-sm leading-relaxed text-ink-muted sm:columns-2 sm:gap-x-10">
      {STATUSES.map((s) => (
        <li
          key={s}
          className="mb-2.5 flex break-inside-avoid items-baseline gap-2.5"
        >
          {/* The palest steps of the ramp all but vanish on white; the
              faint inset ring keeps every swatch visible. */}
          <span
            aria-hidden
            className="size-2.5 shrink-0 translate-y-px rounded-[3px] ring-1 ring-inset ring-ink/10"
            style={{ backgroundColor: PIPELINE_RAMP[s] }}
          />
          <span>
            <span className="font-medium text-ink">
              {STATUS_SHORT_LABELS[s]}
            </span>
            {" — "}
            {STATUS_DESCRIPTIONS[s]}
          </span>
        </li>
      ))}
    </ul>
  );
}

function HeroNumber({
  label,
  actual,
  target,
  href,
  inFlight = 0,
  footnote,
  tone = "accent",
}: {
  label: string;
  actual: number;
  target: number;
  href: string;
  /** Counted toward nothing yet, but real — drawn as a ghost segment so a
   *  headline of 0 never reads as "nothing is happening". */
  inFlight?: number;
  footnote?: string;
  /** highlight is the confirmed-ROI warm note; everything else is accent. */
  tone?: "accent" | "highlight";
}) {
  const pct = Math.min(100, Math.round((actual / target) * 100));
  const inFlightPct = inFlight
    ? Math.max(2, Math.min(100 - pct, Math.round((inFlight / target) * 100)))
    : 0;
  return (
    <Link
      href={href}
      className="card group block p-6 transition-shadow hover:shadow-lift md:p-7"
    >
      <p className="eyebrow">{label}</p>
      <p className="mt-3 flex items-baseline gap-2 font-serif text-5xl leading-none tracking-tight tabular-nums text-ink md:text-6xl">
        {actual}
        <span className="font-sans text-lg tracking-normal text-ink-faint">
          {" "}
          of {target}
        </span>
      </p>
      <div
        role="img"
        aria-label={
          inFlight
            ? `${actual} of ${target}, plus ${inFlight} in flight`
            : `${actual} of ${target}`
        }
        className="mt-5 flex h-1.5 overflow-hidden rounded-full bg-wash"
      >
        <div
          className={`h-full shrink-0 ${tone === "highlight" ? "bg-highlight" : "bg-accent"}`}
          style={{ width: `${pct}%` }}
        />
        {inFlightPct > 0 && (
          <div
            className={`h-full shrink-0 ${tone === "highlight" ? "bg-highlight/30" : "bg-accent/25"}`}
            style={{ width: `${inFlightPct}%` }}
          />
        )}
      </div>
      {footnote && (
        <p className="mt-4 text-sm leading-relaxed text-ink-muted">
          {footnote}
        </p>
      )}
    </Link>
  );
}

/**
 * Shade for one slot of an ELT owner's share, furthest along first: counted
 * toward the 15 in the warm confirmed-ROI note, then Qualified awaiting ROI
 * in the qualified navy, then still in the pipeline in a pale blue. An empty
 * slot is an outline, like the coverage dots, so it never reads as a fourth
 * shade.
 */
const ELT_SHADES = {
  confirmedRoi: "bg-highlight",
  qualifiedInFlight: "bg-st-qualified",
  inPipeline: "bg-accent/30",
  empty: "bg-paper ring-1 ring-inset ring-hairline-strong",
} as const;

function eltSlotClass(i: number, o: EltProgressRow, target: number): string {
  const cr = Math.min(o.confirmedRoi, target);
  const q = Math.min(o.qualifiedInFlight, target - cr);
  const p = Math.min(o.inPipeline, target - cr - q);
  if (i < cr) return ELT_SHADES.confirmedRoi;
  if (i < cr + q) return ELT_SHADES.qualifiedInFlight;
  if (i < cr + q + p) return ELT_SHADES.inPipeline;
  return ELT_SHADES.empty;
}

/** "0 of 3 · 1 in the pipeline" — the detail after the count, or nothing. */
function eltDetail(o: EltProgressRow): string | null {
  const parts: string[] = [];
  if (o.qualifiedInFlight > 0)
    parts.push(`${o.qualifiedInFlight} Qualified awaiting ROI confirmation`);
  if (o.inPipeline > 0) parts.push(`${o.inPipeline} in the pipeline`);
  return parts.length ? parts.join(" · ") : null;
}

/** e.g. "1 in flight — 1 has all four gates met, waiting on the Qualified gate." */
function inFlightNote(
  inFlight: number,
  readyForGate: number,
): string | undefined {
  if (inFlight === 0) return undefined;
  const lead = `${inFlight} in flight`;
  if (readyForGate === 0) return `${lead}, none through the four gates yet.`;
  const subject = readyForGate === 1 ? "1 has" : `${readyForGate} have`;
  return `${lead} — ${subject} all four gates met, waiting on the Qualified gate.`;
}

/**
 * A dashboard section: the shared Section heading, inside the named region
 * each block has always been. Section only takes an aria-label when it has
 * no visible title, so the label rides on a wrapper to keep the landmarks.
 */
function Block({
  label,
  ...props
}: { label: string } & React.ComponentProps<typeof Section>) {
  return (
    <section aria-label={label}>
      <Section {...props} />
    </section>
  );
}

/** One group inside Needs attention: a small heading, an optional note, a list. */
function AttentionGroup({
  title,
  note,
  children,
}: {
  title: string;
  note?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="px-5 py-4">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {note && (
        <p className="mt-0.5 text-xs leading-relaxed text-ink-faint">{note}</p>
      )}
      <div className="mt-2">{children}</div>
    </div>
  );
}

function AttentionList({ children }: { children: React.ReactNode }) {
  return <ul className="space-y-1.5 text-sm leading-relaxed">{children}</ul>;
}

function AttentionLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="font-medium text-ink hover:text-accent-deep hover:underline"
    >
      {children}
    </Link>
  );
}

/** The all-clear line a group shows when it has nothing to list. */
function AttentionClear({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-ink-muted">{children}</p>;
}

export async function ProgramDashboard() {
  const user = await getCurrentUser();
  const chart = parsePipelineChart(user?.pipelineChart);
  const [counts, elt, coverage, movement, attention, community] =
    await Promise.all([
      getProgramCounts(),
      getEltProgress(),
      getTeamCoverage(),
      getMovement(7),
      getAttentionFlags(),
      // The community queue is a list of decisions only an admin can make, so
      // it is chrome they alone see — not a fourth read exception: every record
      // on it is public in the casebook. Gate the fetch, not just the markup.
      // This reads the effective role, so an admin previewing as an employee
      // loses the card.
      canManageProgram(user?.role ?? "viewer")
        ? getCommunitySubmissions(5)
        : Promise.resolve(null),
    ]);

  const awaitingRoi = counts.byStatus.qualified;
  const targetWarning = targetSumWarning(
    elt.filter((o) => o.target !== null).map((o) => ({ target: o.target! })),
  );

  const quietTeams = coverage.filter((t) => t.useCaseCount === 0);

  return (
    <div className="space-y-16">
      {/* ------------------------------------------------ the two numbers */}
      <Section label="Program targets">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <HeroNumber
            label="Documented use cases — Qualified or better"
            actual={counts.documented}
            target={TARGET_DOCUMENTED}
            inFlight={counts.inFlight}
            footnote={inFlightNote(counts.inFlight, counts.readyForGate)}
            // An empty filter is a dead end; send them to the real work instead.
            href={
              counts.documented > 0
                ? "/use-cases?status=documented"
                : "/use-cases"
            }
          />
          <HeroNumber
            label="Quantified, positive ROI — Confirmed"
            actual={counts.confirmedRoi}
            target={TARGET_ROI}
            inFlight={awaitingRoi}
            tone="highlight"
            footnote={
              awaitingRoi
                ? `${awaitingRoi} Qualified ${awaitingRoi === 1 ? "record is" : "records are"} awaiting ROI confirmation.`
                : undefined
            }
            href={
              counts.confirmedRoi > 0
                ? "/use-cases?status=confirmed_positive_roi"
                : awaitingRoi > 0
                  ? "/use-cases?status=qualified"
                  : "/use-cases"
            }
          />
        </div>
      </Section>

      {/* ------------------------------------------------ pipeline */}
      <Block
        label="Pipeline"
        title="The pipeline"
        description={
          <>
            All {counts.total} use cases by status. Click a stage to see its
            records.
          </>
        }
      >
        <div className="card p-5 md:p-6">
          {/* Both drawings render here; the switcher shows one and remembers
              which, so the choice costs a click and never a page load. */}
          <PipelineSwitcher
            initial={chart}
            charts={{
              conversion: <PipelineConversion byStatus={counts.byStatus} />,
              // The key rides with this drawing alone. Its stations are too
              // narrow to print a sentence under, where the funnel says the
              // same thing on each row — so pairing the key with the funnel
              // too would only print everything twice.
              platforms: (
                <>
                  <PipelineQueues byStatus={counts.byStatus} />
                  <StageKey />
                </>
              ),
            }}
          />
        </div>
        <p className="mt-4 max-w-prose text-sm leading-relaxed text-ink-muted">
          The dashed line is the Qualified gate. Only Kate moves a record across
          it — the last two stages are hers to set, and they are the two the
          program counts.
        </p>
      </Block>

      {/* ------------------------------------------------ the 15 by ELT org */}
      <Block
        label="The 15 by ELT org"
        title="The 15, by ELT owner"
        description={
          <>
            Confirmed Positive ROI counts against each owner&rsquo;s share of
            the 15. Shades show how far along the rest is. Click an owner to see
            their records.
            {targetWarning && (
              <span className="text-flag"> {targetWarning}</span>
            )}
          </>
        }
      >
        <div className="card overflow-hidden">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 border-b border-hairline bg-surface px-5 py-3 text-xs text-ink-muted">
            {[
              ["Counts toward the 15", ELT_SHADES.confirmedRoi],
              ["Qualified, ROI pending", ELT_SHADES.qualifiedInFlight],
              ["In the pipeline", ELT_SHADES.inPipeline],
            ].map(([caption, shade]) => (
              <li key={caption} className="flex items-center gap-2">
                <span aria-hidden className={`h-2.5 w-4 rounded-[3px] ${shade}`} />
                {caption}
              </li>
            ))}
          </ul>
          <ul className="divide-y divide-hairline">
            {elt.map((o) => {
              const detail = eltDetail(o);
              return (
                <li key={o.name}>
                  <Link
                    href={`/use-cases?elt=${o.id ?? "none"}`}
                    className="group block px-5 py-3.5 transition-colors hover:bg-surface"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <span className="text-sm font-medium text-ink group-hover:text-accent-deep">
                        {o.name}
                        {o.note && (
                          <span
                            className="ml-1.5 cursor-help text-flag"
                            title={o.note}
                            aria-label={`Note: ${o.note}`}
                          >
                            ⚠
                          </span>
                        )}
                      </span>
                      <span className="text-sm tabular-nums text-ink-muted">
                        <span className="font-medium text-ink">
                          {o.confirmedRoi}
                        </span>
                        {o.target !== null ? ` of ${o.target}` : ""}
                        {detail && (
                          <span className="text-ink-faint"> · {detail}</span>
                        )}
                      </span>
                    </div>
                    {o.target !== null && (
                      <div
                        role="img"
                        aria-label={`${o.name}: ${o.confirmedRoi} of ${o.target} counted${detail ? `, ${detail}` : ""}`}
                        className="mt-2 flex h-2.5 gap-1"
                      >
                        {Array.from({ length: o.target }).map((_, i) => (
                          <span
                            key={i}
                            className={`h-full flex-1 rounded-[3px] ${eltSlotClass(i, o, o.target!)}`}
                          />
                        ))}
                      </div>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </Block>

      {/* ------------------------------------------------ team coverage */}
      <Block
        label="Team coverage"
        title="Coverage by team"
        description={
          <>
            Every AI Lead builds two workflows for their function.
            {quietTeams.length > 0 &&
              ` ${quietTeams.length} ${quietTeams.length === 1 ? "team has" : "teams have"} nothing logged yet.`}
          </>
        }
      >
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-sm">
              <thead>
                <tr className="border-b border-hairline bg-surface text-left">
                  <th className="eyebrow px-5 py-3">Team</th>
                  <th className="eyebrow px-5 py-3">AI Lead(s)</th>
                  <th className="eyebrow px-5 py-3 text-right">Logged</th>
                  <th className="eyebrow px-5 py-3">Toward 2 per lead</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {coverage.map((t) => (
                  <tr
                    key={t.teamId}
                    className={t.useCaseCount === 0 ? "text-ink-muted" : "text-ink"}
                  >
                    <td className="px-5 py-3">
                      <span className="text-xs text-ink-faint">
                        {DEPARTMENT_LABELS[t.department]}
                      </span>
                      <span className="block font-medium">{t.teamName}</span>
                    </td>
                    <td className="px-5 py-3">
                      <PersonLinks
                        people={t.leads.map((l) => ({
                          displayName: l.name,
                          personId: l.personId,
                        }))}
                      />
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">
                      {t.useCaseCount === 0 ? (
                        <span className="font-medium text-flag">0</span>
                      ) : (
                        t.useCaseCount
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className="inline-flex gap-1.5"
                        role="img"
                        aria-label={`${Math.min(t.useCaseCount, t.target)} of ${t.target}`}
                      >
                        {Array.from({ length: t.target }).map((_, i) => (
                          <span
                            key={i}
                            className={`size-2.5 rounded-full ${
                              i < t.useCaseCount
                                ? "bg-accent"
                                : "ring-1 ring-inset ring-hairline-strong"
                            }`}
                          />
                        ))}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Block>

      {/* ------------------------------------ community submissions */}
      {community && community.total > 0 && (
        <Block
          label="Community submissions"
          title="Community submissions"
          description={
            <>
              {community.total} {community.total === 1 ? "record" : "records"}{" "}
              logged outside the program. Nothing here counts toward the 45 or
              the 15 until an admin says it does.
            </>
          }
          action={
            <Link
              href="/use-cases?program=community"
              className="font-medium text-accent-deep hover:underline"
            >
              See all {community.total} →
            </Link>
          }
        >
          <ul className="card divide-y divide-hairline">
            {community.recent.map((c) => (
              <li
                key={c.id}
                className="flex items-baseline gap-4 px-5 py-3 text-sm"
              >
                <span className="w-14 shrink-0 text-xs tabular-nums text-ink-faint">
                  {fmtDateShort(c.createdAt)}
                </span>
                <Link
                  href={`/use-cases/${c.id}`}
                  className="min-w-0 truncate font-medium text-ink hover:text-accent-deep hover:underline"
                >
                  {c.title}
                </Link>
                {c.ownerName && (
                  <span className="ml-auto shrink-0 text-ink-faint">
                    {c.ownerName}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Block>
      )}

      <div className="grid grid-cols-1 gap-x-10 gap-y-16 lg:grid-cols-2">
        {/* ---------------------------------------------- movement */}
        <Block label="Movement this week" title="Movement this week">
          {movement.length === 0 ? (
            <p className="card px-5 py-4 text-sm text-ink-muted">
              A quiet week so far — nothing new logged, nothing moved.
            </p>
          ) : (
            <ul className="card divide-y divide-hairline">
              {movement.slice(0, 12).map((m) => (
                <li key={m.id} className="flex gap-4 px-5 py-3 text-sm">
                  <span className="w-14 shrink-0 pt-px text-xs tabular-nums text-ink-faint">
                    {fmtDateShort(m.createdAt)}
                  </span>
                  <span className="min-w-0 leading-relaxed">
                    <Link
                      href={`/use-cases/${m.useCaseId}`}
                      className="font-medium text-ink hover:text-accent-deep hover:underline"
                    >
                      {m.title}
                    </Link>{" "}
                    <span className="text-ink-muted">
                      {m.fromStatus === null ? (
                        `logged at ${STATUS_LABELS[m.toStatus]}`
                      ) : m.reachedConfirmedRoi ? (
                        <span className="font-medium text-highlight-deep">
                          confirmed positive ROI — counts toward the 15
                        </span>
                      ) : (
                        `moved to ${STATUS_LABELS[m.toStatus]}`
                      )}
                      {m.changedByName ? ` · ${m.changedByName}` : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Block>

        {/* ---------------------------------------------- attention */}
        <Block label="Needs attention" title="Needs attention">
          <div className="card divide-y divide-hairline">
            {/* Only when there is something: unlike the lists below, an
                empty one here is the normal state, not reassurance. */}
            {attention.readyToConfirm.length > 0 && (
              <AttentionGroup
                title="Ready for Confirmed Positive ROI"
                note={
                  <>
                    Qualified, with the ROI checklist complete. Nothing is left
                    for the people on them to do &mdash; the decision about the
                    15 is Kate&rsquo;s.
                  </>
                }
              >
                <AttentionList>
                  {attention.readyToConfirm.map((s) => (
                    <li key={s.id}>
                      <AttentionLink href={`/use-cases/${s.id}`}>
                        {s.title}
                      </AttentionLink>
                      {s.qualifiedAt && (
                        <span className="text-ink-muted">
                          {" "}
                          &mdash; qualified {fmtDateShort(s.qualifiedAt)}
                        </span>
                      )}
                    </li>
                  ))}
                </AttentionList>
              </AttentionGroup>
            )}
            <AttentionGroup title={`Sitting still ${attention.staleDays}+ days`}>
              {attention.stale.length === 0 ? (
                <AttentionClear>
                  Nothing stuck. Every record has moved recently.
                </AttentionClear>
              ) : (
                <AttentionList>
                  {attention.stale.map((s) => (
                    <li key={s.id}>
                      <AttentionLink href={`/use-cases/${s.id}`}>
                        {s.title}
                      </AttentionLink>{" "}
                      <span className="text-ink-muted">
                        — {s.daysInStatus} days in {STATUS_LABELS[s.status]}
                      </span>
                    </li>
                  ))}
                </AttentionList>
              )}
            </AttentionGroup>
            <AttentionGroup
              title="Launched, ROI not yet scored"
              note="The pipeline of future confirmed wins the ROI review should chase."
            >
              {attention.launchedUnscored.length === 0 ? (
                <AttentionClear>
                  Every launched record has complete ROI scoring.
                </AttentionClear>
              ) : (
                <AttentionList>
                  {attention.launchedUnscored.map((s) => (
                    <li key={s.id}>
                      <AttentionLink href={`/use-cases/${s.id}`}>
                        {s.title}
                      </AttentionLink>{" "}
                      <span className="text-ink-muted">
                        —{" "}
                        {s.roiStatus === "not_yet_measurable"
                          ? "not yet measurable"
                          : "measurement in progress"}
                      </span>
                    </li>
                  ))}
                </AttentionList>
              )}
            </AttentionGroup>
            <AttentionGroup
              title="Revisit date passed"
              note={
                <>
                  Kate&rsquo;s step 6: the date set for measuring actual ROI
                  has come and gone with nothing measured. A number, a new
                  date, or a decision to decommission &mdash; never a blank.
                </>
              }
            >
              {attention.revisitDue.length === 0 ? (
                <AttentionClear>
                  Nothing overdue. Every revisit date is still ahead, or
                  already measured.
                </AttentionClear>
              ) : (
                <AttentionList>
                  {attention.revisitDue.map((s) => (
                    <li key={s.id}>
                      <AttentionLink href={`/use-cases/${s.id}`}>
                        {s.title}
                      </AttentionLink>{" "}
                      <span className="text-ink-muted">
                        &mdash; due {fmtDateShort(s.revisitOn)}
                      </span>
                    </li>
                  ))}
                </AttentionList>
              )}
            </AttentionGroup>
          </div>
        </Block>
      </div>
    </div>
  );
}
