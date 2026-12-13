"use client";

import { useState } from "react";
import { TARGET_DOCUMENTED, TARGET_ROI } from "@/lib/domain";
import { distinctSplit } from "@/lib/pipeline-shapes";
import {
  AttritionRibbon,
  BeckDiagram,
  CoreSample,
  CrowdingMap,
  JourneyBeeswarm,
  LockStaircase,
  OriginalBars,
  PlatformQueues,
  RibbonWithPlatforms,
  RuledTable,
  StageStrip,
  SubwayLine,
  TaperedRoute,
  UniformRoute,
  UnitMarks,
  ZonedMap,
  type SpecimenProps,
} from "./specimens";
import {
  ArrivalsDepartures,
  DwellPlatform,
  JourneyTracks,
  PipelineOverTime,
  StageByTeam,
} from "./proposals";
import {
  ClassicFunnel,
  ConversionReport,
  FunnelAgainstTarget,
  StandingFunnel,
  TaperedTrack,
} from "./funnels";
import { Section } from "@/components/ui/section";

/** A plausible shape for the pipeline at the 45-record target. */
const AT_TARGET = [12, 9, 6, 7, 4, 4, 3];

type Draw = (p: SpecimenProps) => React.ReactNode;

interface Entry {
  name: string;
  verdict: string;
  draw: Draw;
  badge?: "shipped" | "replaced" | "needs-data" | "keeps-figures";
}

const REPLACED: Entry = {
  name: "The original bars",
  badge: "replaced",
  verdict:
    "Bar length is share of the busiest stage, so the busiest stage is always full width no matter what it holds.",
  draw: OriginalBars,
};

const SHIPPED: Entry = {
  name: "Platform queues",
  badge: "shipped",
  verdict:
    "Holds its reading at one record and at forty-five. Past about sixteen at one station the crowd starts to read as an area rather than a queue, which is why the count sits under every platform in numerals.",
  draw: PlatformQueues,
};

const FAMILIES: { title: string; note: string; entries: Entry[] }[] = [
  {
    title: "Read the counts directly",
    note: "These show only what is at each stage right now. They react honestly to strange data — if the numbers look wrong, the chart looks wrong.",
    entries: [
      {
        name: "Unit marks",
        verdict:
          "One square per record. Honest at small counts, where a bar chart has nothing to show. Gets busy past about sixty.",
        draw: UnitMarks,
      },
      {
        name: "Stage strip",
        verdict:
          "Seven tiles, one row, almost no vertical cost. Loses magnitude comparison — the numerals do the work.",
        draw: StageStrip,
      },
      {
        name: "Ruled table",
        verdict:
          "No chart at all. The most stable of the set: identical layout at every dataset, readable at twenty rows, and it carries a second column for free.",
        draw: RuledTable,
      },
      {
        name: "Journey beeswarm",
        verdict:
          "Every record as a dot on one axis. Shows clumping the bars hide, but its height is hostage to the single biggest stage.",
        draw: JourneyBeeswarm,
      },
    ],
  },
  {
    title: "Read how far work got",
    note: "These encode how many records reached each stage or beyond. Because that total can only fall as you move along the pipeline, they always look plausible — shuffle the data and they never look surprised. A chart that cannot look wrong cannot warn you.",
    entries: [
      {
        name: "Attrition ribbon",
        verdict:
          "A band that narrows each time work is left behind. The clearest picture of where the program stalls.",
        draw: AttritionRibbon,
      },
      {
        name: "Subway line",
        verdict:
          "Track thickness is how many got this far; dots are who is waiting. Both quantities in one picture, and they account for each other exactly.",
        draw: SubwayLine,
      },
      {
        name: "Route diagram, tapered",
        verdict:
          "The same idea turned vertical. The only layout that fits Approved by Functional Leader on one line without abbreviating.",
        draw: TaperedRoute,
      },
      {
        name: "Ribbon with platforms",
        verdict:
          "The ribbon, with a pool under each stop for the records parked there. The band narrows by exactly the height of the pool below it.",
        draw: RibbonWithPlatforms,
      },
      {
        name: "Lock staircase",
        verdict:
          "Canal locks: water level is what the chamber holds, the figure over each gate is what passed through. The metaphor is not decorative — the program already calls these gates.",
        draw: LockStaircase,
      },
      {
        name: "Core sample",
        verdict:
          "One column, one cell per record, earliest at the bottom. Column height above any boundary is the number that got that far. Narrowest footprint of the set.",
        draw: CoreSample,
      },
    ],
  },
  {
    title: "Read it as a transit map",
    note: "Uniform line, stations, and a count of who is waiting at each one. The family the shipped design came from.",
    entries: [
      {
        name: "Beck diagram",
        verdict:
          "The Underground treatment, dog-leg and all. Disc area is the crowd — too soft an encoding to read precisely, so the numeral carries it.",
        draw: BeckDiagram,
      },
      {
        name: "Crowding map",
        verdict:
          "Every disc the same size, shaded by congestion. Answers where is work piling up better than anything else here — a different question, and one worth its own view.",
        draw: CrowdingMap,
      },
      {
        name: "Route diagram, uniform",
        verdict:
          "The in-car service strip. Full station names, one dot per record, count flush right. Least map-like, most practical.",
        draw: UniformRoute,
      },
      {
        name: "Zoned map",
        verdict:
          "The map plus fare zones, where the zones are the two counting rules. Zone edges land on Qualified and Confirmed Positive ROI, so the 45 and the 15 become regions of one picture.",
        draw: ZonedMap,
      },
    ],
  },
];

const FUNNELS: Entry[] = [
  {
    name: "Tapered track",
    badge: "keeps-figures",
    verdict:
      "The chart on the dashboard, unchanged, except the track thickens toward Discovery and thins toward ROI. Everything about the current design survives; the funnel is the line itself. The smallest possible change that answers the ask.",
    draw: TaperedTrack,
  },
  {
    name: "Standing funnel",
    badge: "keeps-figures",
    verdict:
      "Upright, in the orientation a funnel is normally drawn, with the records waiting at each stage standing inside its band. Keeps the crowd and gains the funnel.",
    draw: StandingFunnel,
  },
  {
    name: "Classic funnel",
    verdict:
      "The canonical trapezoid: count reaching each stage inside the band, conversion from the stage above beside it, and how many stopped there. What a sales leader expects to see.",
    draw: ClassicFunnel,
  },
  {
    name: "Conversion report",
    verdict:
      "The layout a CRM actually renders. Least pictorial, most informative, and the only one where a weak step announces itself rather than having to be inferred from a shape.",
    draw: ConversionReport,
  },
  {
    name: "Funnel against target",
    verdict:
      `Scaled to the ${TARGET_DOCUMENTED} rather than to today, with the widths needed for ${TARGET_DOCUMENTED} documented and ${TARGET_ROI} confirmed drawn as dashed outlines. The only one that shows the gap rather than the shape.`,
    draw: FunnelAgainstTarget,
  },
];

const PROPOSALS: Entry[] = [
  {
    name: "Dwell platform",
    badge: "needs-data",
    verdict:
      "The shipped chart, with every figure shaded by how long that record has stood there. Turns how many into how many, and how stuck. Needs days-in-status, which status_changes already records.",
    draw: DwellPlatform,
  },
  {
    name: "Pipeline over time",
    badge: "needs-data",
    verdict:
      "Status down one axis, the last eight weeks down the other. The one drawing here that shows a stage filling up rather than merely being full. Needs a weekly snapshot query.",
    draw: PipelineOverTime,
  },
  {
    name: "Journey tracks",
    badge: "needs-data",
    verdict:
      "One track per record, marked at the station it is sitting at, sorted so the longest waits sink to the bottom of each stage. A departures board for the whole casebook.",
    draw: JourneyTracks,
  },
  {
    name: "Stage by team",
    badge: "needs-data",
    verdict:
      "Where work is stuck, and whose it is. Coverage by team and the pipeline are separate sections today, so nobody can see that one team owns most of a jam. Needs a status-by-team roll-up.",
    draw: StageByTeam,
  },
  {
    name: "Arrivals and departures",
    badge: "needs-data",
    verdict:
      "Per stage, how many arrived and how many moved on over four weeks. A big crowd with healthy throughput is fine; a big crowd nothing leaves is the actual problem, and no snapshot can tell them apart.",
    draw: ArrivalsDepartures,
  },
];

/**
 * Numbers are assigned by where a drawing sits on the page, not authored
 * alongside it — so they always read 00, 01, 02 … as you scroll, and
 * reordering a family renumbers everything after it automatically.
 *
 * 00 is the chart that was replaced; it was never a candidate. 01 is the one
 * that shipped, then the five funnels, the fourteen it beat, and the five
 * proposals.
 */
const NUMBERS = new Map<Entry, string>([[REPLACED, "00"]]);
[
  SHIPPED,
  ...FUNNELS,
  ...FAMILIES.flatMap((f) => f.entries),
  ...PROPOSALS,
].forEach((entry, i) => NUMBERS.set(entry, String(i + 1).padStart(2, "0")));

/**
 * Badge tones. The warm highlight is reserved for confirmed positive ROI, so
 * "On the dashboard" takes the solid blue instead; the retired chart goes
 * neutral, and the label always says what the colour means.
 */
const BADGES = {
  shipped: { text: "On the dashboard", cls: "bg-accent text-paper" },
  replaced: {
    text: "Replaced",
    cls: "bg-surface text-ink-muted ring-1 ring-inset ring-hairline-strong",
  },
  "needs-data": { text: "Needs new data", cls: "bg-flag-wash text-flag" },
  "keeps-figures": {
    text: "Keeps the figures",
    cls: "bg-accent-wash text-accent-deep",
  },
} as const;

function Specimen({ entry, n }: { entry: Entry; n: number[] }) {
  const Draw = entry.draw;
  const badge = entry.badge ? BADGES[entry.badge] : null;
  return (
    <article
      className={`overflow-hidden rounded-lg border bg-paper shadow-card ${
        entry.badge === "shipped" ? "border-accent/50" : "border-hairline"
      }`}
    >
      <div className="border-b border-hairline bg-surface px-5 py-4 md:px-6">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
          <span className="font-mono text-xs tabular-nums text-ink-faint">
            {NUMBERS.get(entry)}
          </span>
          <h3 className="font-serif text-lg tracking-tight text-ink">
            {entry.name}
          </h3>
          {badge && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide ${badge.cls}`}
            >
              {badge.text}
            </span>
          )}
        </div>
        <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink-muted">
          {entry.verdict}
        </p>
      </div>
      <div className="overflow-x-auto px-5 py-6 md:px-6">
        <div className="min-w-[520px]">
          <Draw n={n} />
        </div>
      </div>
    </article>
  );
}

export function GraphGallery({ live }: { live: number[] }) {
  const [n, setN] = useState<number[]>(live);
  const [mode, setMode] = useState<"live" | "target" | "shuffle">("live");

  function choose(next: "live" | "target" | "shuffle") {
    setMode(next);
    if (next === "live") setN(live);
    else if (next === "target") setN(AT_TARGET);
    else setN(distinctSplit(TARGET_DOCUMENTED, 7));
  }

  const controls = [
    ["live", `Live · ${live.reduce((a, b) => a + b, 0)} records`],
    ["target", `At target · ${TARGET_DOCUMENTED}`],
    ["shuffle", `Shuffle ${TARGET_DOCUMENTED}`],
  ] as const;

  return (
    <div>
      {/* Sticks under the app header (h-16), bleeding to the edges of the
          page's px-6 gutter so the drawings scroll cleanly beneath it. */}
      <div className="sticky top-16 z-10 -mx-6 mb-12 border-b border-hairline bg-paper/95 px-6 py-3 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="eyebrow">Data</span>
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-surface p-1 ring-1 ring-inset ring-hairline">
            {controls.map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={mode === key}
                onClick={() => choose(key)}
                className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
                  mode === key
                    ? "bg-paper text-ink shadow-card ring-1 ring-hairline"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="basis-full whitespace-pre-wrap text-xs tabular-nums text-ink-faint">
            {n
              .map(
                (v, i) =>
                  `${["Discovery", "FL Approved", "Building", "Testing", "Launched", "Qualified", "ROI"][i]} ${v}`,
              )
              .join("   ")}
            {mode !== "live" && " · illustrative, not the casebook"}
          </p>
        </div>
      </div>

      <div className="space-y-20">
        <Section
          title="What was wrong with the old one"
          description={
            <p>
              Seven bars, each scaled against the busiest stage. That works when
              the numbers are large and spread out; ours are neither. The busiest
              stage is always a full-width bar, so a stage holding 3 and a stage
              holding 40 look identical — and an empty stage got a stub of colour
              that read as a small non-zero value.
            </p>
          }
        >
          <Specimen entry={REPLACED} n={n} />
        </Section>

        <Section
          title="What shipped"
          description={
            <p>
              A transit line. One station per status, one standing figure for
              every record waiting there, so a busy stage is a crowded platform.
              A figure is always the same size — a busier station stands deeper,
              never denser — and crowds wrap into ranks of eight, spread evenly,
              so no rank is ever left holding a single figure.
            </p>
          }
        >
          <Specimen entry={SHIPPED} n={n} />
        </Section>

        <Section
          title="As a sales funnel"
          description={
            <div className="space-y-4">
              <p>
                Five ways to restructure it the way Kate asked. All of them encode{" "}
                <strong className="font-medium text-ink">cumulative reach</strong>{" "}
                — the width at a stage is how many records are at that stage or
                beyond — which is what makes a funnel a funnel. The first two keep
                the standing figures from the current chart; the last three are
                funnels proper.
              </p>
              <div className="space-y-2 rounded-lg border border-flag/30 bg-flag-wash px-5 py-4 text-sm leading-relaxed">
                <p className="font-medium text-ink">
                  Two things to weigh before choosing one
                </p>
                <p className="text-ink-muted">
                  <strong className="font-medium text-ink">
                    A funnel implies passed through; this shows at or beyond.
                  </strong>{" "}
                  An admin can move a record from any status to any other,
                  including straight to Confirmed Positive ROI without it ever
                  being Qualified. So the widths are true of the casebook right
                  now, but the conversion percentages are computed from that
                  snapshot rather than from the transitions in{" "}
                  <code className="rounded bg-paper px-1 text-ink">status_changes</code>
                  . Reading them as real conversion needs that query first.
                </p>
                <p className="text-ink-muted">
                  <strong className="font-medium text-ink">
                    A funnel can never look wrong.
                  </strong>{" "}
                  Cumulative reach only falls as you move down the pipeline, so
                  every drawing here narrows tidily whatever the data does — hit{" "}
                  <em>Shuffle</em> and watch none of them look surprised. That is
                  the property the rest of this page argues against. It is a fair
                  trade for a shape everyone already reads fluently, but it should
                  be a knowing one.
                </p>
              </div>
            </div>
          }
        >
          <div className="space-y-6">
            {FUNNELS.map((entry) => (
              <Specimen key={entry.name} entry={entry} n={n} />
            ))}
          </div>
        </Section>

        <Section
          title="The fourteen it beat"
          description={
            <p>
              Fifteen designs were drawn against the same data. Here are the
              fourteen that were not chosen, grouped into three families by what
              they encode — the family matters more than the styling, because it
              decides which question a chart can answer at all.
            </p>
          }
        >
          <div className="space-y-14">
            {FAMILIES.map((family) => (
              <div key={family.title} className="space-y-6">
                <div className="max-w-prose space-y-1.5 border-t border-hairline pt-6">
                  <h3 className="font-serif text-xl tracking-tight text-ink">
                    {family.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {family.note}
                  </p>
                </div>
                <div className="space-y-6">
                  {family.entries.map((entry) => (
                    <Specimen key={entry.name} entry={entry} n={n} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Five worth considering next"
          description={
            <div className="space-y-3">
              <p>
                Every drawing above answers the same question: how many records
                are at each status right now. These five ask something the
                dashboard cannot currently answer, because each needs a dimension
                we record but never query — how long a record has stood where it
                is, how the crowd moved week to week, whose team it belongs to.
              </p>
              <p className="text-sm text-flag">
                The shapes are real. The numbers in them are derived from the
                counts above, not measured, so read the form and ignore the
                figures.
              </p>
            </div>
          }
        >
          <div className="space-y-6">
            {PROPOSALS.map((entry) => (
              <Specimen key={entry.name} entry={entry} n={n} />
            ))}
          </div>
        </Section>

        <Section title="How it was decided">
          <dl className="card max-w-3xl divide-y divide-hairline text-sm">
            {[
              ["Honest at 1", "Most stages hold a handful of records. Anything needing large numbers to say something was out."],
              ["Honest at 45", `Every design was drawn against the live casebook, the ${TARGET_DOCUMENTED}-record target, and randomly shuffled counts.`],
              ["Able to look wrong", "The cumulative family always looks reasonable whatever the data does. That ruled out six otherwise strong options."],
              ["The number you click matches the number you land on", "Each station links to its own filtered list. A chart of running totals would show one number and deliver another."],
              ["Legible without instruction", "No legend, no scale to consult. A crowded platform explains itself to someone opening the dashboard for the first time."],
            ].map(([term, detail]) => (
              <div key={term} className="px-5 py-4">
                <dt className="font-medium text-ink">{term}</dt>
                <dd className="mt-0.5 leading-relaxed text-ink-muted">{detail}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </div>
  );
}
