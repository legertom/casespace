/**
 * The program snapshot: every number and story the program has right now, in
 * one place, as a page and as one block of text to paste into a slide deck,
 * a doc, or an AI assistant that cannot open CaseSpace itself. Pure, so the
 * arithmetic is the home page's arithmetic and the rules are tested:
 *
 * - The counts and the hours total are the showcase's (lib/showcase): the
 *   45 counts Qualified-or-better program records, the 15 counts Confirmed,
 *   and the hours add only confirmed, time-saved records from their
 *   structured before/after fields.
 * - "Waiting on Kate" uses the record page's own rules: ready to confirm
 *   (isReadyToConfirm), numbers in but a tick missing (isScored), and
 *   measured at a status Kate cannot confirm from.
 * - Nothing is ranked. Confirmed wins run newest first, the AI Leads and the
 *   people behind the work alphabetically, departments in their usual order.
 * - No dollars: a net-impact sentence with a dollar figure is left out
 *   (openNetImpact), and the annual-ROI note is never read at all.
 * - It is a moment in time, and says so. AI Leads keep adding data, so the
 *   text carries the time it was taken and a line asking to take it again.
 */
import {
  DEPARTMENT_LABELS,
  STATUSES,
  STATUS_LABELS,
  TARGET_DOCUMENTED,
  TARGET_ROI,
  countsTowardDocumented,
  roiGaps,
  statusRank,
  type Department,
  type RoiFields,
  type UcStatus,
} from "./domain";
import { isReadyToConfirm } from "./ready-to-confirm";
import { isScored } from "./roi-scored";
import { actualRoi, fmtPayback, fmtPct } from "./roi";
import {
  beforeAfterLine,
  departmentsAtWork,
  fmtRoundHours,
  hasDollarFigure,
  hoursGivenBack,
  hoursSavedPerYear,
  openNetImpact,
  orderFeatured,
  peopleBehind,
  type ShowcasePerson,
  type ShowcaseRecord,
} from "./showcase";

/** A showcase record plus the ROI checklist fields "waiting on Kate" reads. */
export interface SnapshotRecord extends ShowcaseRecord, RoiFields {}

export interface SnapshotLead {
  name: string;
  department: Department;
  /** The roster's word for the lead; anything but "assigned" is said aloud. */
  state: "assigned" | "unassigned" | "pending";
  teams: string[];
  /** Google profile photo, once the lead has signed in. */
  image: string | null;
}

/** One record, as the snapshot tells it. */
export interface SnapshotRow {
  id: string;
  title: string;
  status: UcStatus;
  inProgram: boolean;
  department: Department | null;
  teamName: string | null;
  people: ShowcasePerson[];
  description: string;
  /** The net-impact sentence, when it is safe for everyone to read. */
  netImpact: string | null;
  /** True when the record has a net-impact sentence the snapshot left out for carrying a dollar figure. */
  netImpactWithheld: boolean;
  /** "8 → 1 hours a month", when the measurement is there. */
  beforeAfter: string | null;
  /** Measured hours a year, time-saved records only. */
  hoursPerYear: number | null;
  /** "1,278%" — the measured year-one ROI, time-saved records only. */
  yearOneRoi: string | null;
  /** "under a month", time-saved records only. */
  payback: string | null;
  successCriterion: string | null;
  criterionMet: RoiFields["successCriterionMet"];
  measurement: RoiFields["roiStatus"];
  /** What still stands between the record and complete ROI scoring. */
  gaps: string[];
  roiConfirmedAt: Date | null;
}

export interface Snapshot {
  asOf: Date;
  documented: number;
  confirmed: number;
  targetDocumented: number;
  targetConfirmed: number;
  /** Hours a year from confirmed, time-saved program records. */
  hours: number;
  /** How many records the hours rest on. */
  hoursCounted: number;
  /** Everyone credited on a documented workflow, alphabetically, once each. */
  builders: ShowcasePerson[];
  departments: { department: Department; documented: number; confirmed: number }[];
  programTotal: number;
  communityTotal: number;
  /** Program records sitting at each status right now. */
  byStatus: Record<UcStatus, number>;
  /** Program records at each status or past it. */
  reached: Record<UcStatus, number>;
  readyToConfirm: SnapshotRow[];
  numbersIn: SnapshotRow[];
  measuredEarly: SnapshotRow[];
  /** Arithmetic, not a forecast: the two headline numbers if Kate confirmed every ready record. */
  ifReadyConfirmed: { confirmed: number; hours: number };
  featured: SnapshotRow[];
  confirmedWins: SnapshotRow[];
  qualifiedNotConfirmed: SnapshotRow[];
  beforeQualified: SnapshotRow[];
  community: SnapshotRow[];
  leads: SnapshotLead[];
}

const byName = (a: string, b: string) =>
  a.localeCompare(b, "en", { sensitivity: "base" });

export function snapshotRow(r: SnapshotRecord): SnapshotRow {
  const hours = hoursSavedPerYear(r);
  const roi = r.valueType === "time_saved" ? actualRoi(r) : null;
  return {
    id: r.id,
    title: r.title,
    status: r.status,
    inProgram: r.inProgram,
    department: r.department,
    teamName: r.teamName,
    people: r.authors,
    description: r.description,
    netImpact: openNetImpact(r.netImpactStatement),
    netImpactWithheld: hasDollarFigure(r.netImpactStatement),
    beforeAfter: beforeAfterLine(r),
    hoursPerYear: hours,
    yearOneRoi: roi?.ok ? fmtPct(roi.figures.yearOneRoiPct) : null,
    payback: roi?.ok ? fmtPayback(roi.figures.paybackMonths) : null,
    successCriterion: r.successCriterion?.trim() || null,
    criterionMet: r.successCriterionMet,
    measurement: r.roiStatus,
    gaps: roiGaps(r),
    roiConfirmedAt: r.roiConfirmedAt,
  };
}

export function buildSnapshot(input: {
  records: SnapshotRecord[];
  featuredIds: readonly string[];
  leads: SnapshotLead[];
  asOf: Date;
}): Snapshot {
  const { records, featuredIds, asOf } = input;
  const program = records.filter((r) => r.inProgram);
  const documentedRecs = program.filter((r) => countsTowardDocumented(r.status));
  const confirmedRecs = program
    .filter((r) => r.status === "confirmed_positive_roi")
    .sort(
      (a, b) =>
        (b.roiConfirmedAt?.getTime() ?? 0) - (a.roiConfirmedAt?.getTime() ?? 0) ||
        byName(a.title, b.title),
    );

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<
    UcStatus,
    number
  >;
  for (const r of program) byStatus[r.status]++;
  const reached = Object.fromEntries(
    STATUSES.map((s) => [
      s,
      program.filter((r) => statusRank(r.status) >= statusRank(s)).length,
    ]),
  ) as Record<UcStatus, number>;

  const { hours, counted } = hoursGivenBack(records);

  const notConfirmed = program.filter((r) => r.status !== "confirmed_positive_roi");
  const ready = notConfirmed.filter(isReadyToConfirm);
  const numbersIn = notConfirmed.filter((r) => isScored(r) && !isReadyToConfirm(r));
  const measuredEarly = notConfirmed.filter(
    (r) => r.postValue !== null && statusRank(r.status) < statusRank("launched"),
  );
  const readyHours = ready.reduce((sum, r) => sum + (hoursSavedPerYear(r) ?? 0), 0);

  const alpha = (rs: SnapshotRecord[]) =>
    [...rs].sort((a, b) => byName(a.title, b.title));

  return {
    asOf,
    documented: documentedRecs.length,
    confirmed: confirmedRecs.length,
    targetDocumented: TARGET_DOCUMENTED,
    targetConfirmed: TARGET_ROI,
    hours,
    hoursCounted: counted,
    builders: peopleBehind(documentedRecs),
    departments: departmentsAtWork(documentedRecs),
    programTotal: program.length,
    communityTotal: records.length - program.length,
    byStatus,
    reached,
    readyToConfirm: alpha(ready).map(snapshotRow),
    numbersIn: alpha(numbersIn).map(snapshotRow),
    measuredEarly: alpha(measuredEarly).map(snapshotRow),
    ifReadyConfirmed: {
      confirmed: confirmedRecs.length + ready.length,
      hours: hours + readyHours,
    },
    featured: orderFeatured(featuredIds, records).map(snapshotRow),
    confirmedWins: confirmedRecs.map(snapshotRow),
    qualifiedNotConfirmed: alpha(program.filter((r) => r.status === "qualified")).map(
      snapshotRow,
    ),
    beforeQualified: [...program]
      .filter((r) => !countsTowardDocumented(r.status))
      .sort(
        (a, b) =>
          statusRank(b.status) - statusRank(a.status) || byName(a.title, b.title),
      )
      .map(snapshotRow),
    community: alpha(records.filter((r) => !r.inProgram)).map(snapshotRow),
    leads: [...input.leads].sort((a, b) => byName(a.name, b.name)),
  };
}

/**
 * A bigger copy of a Google profile photo. Google serves these at a size set
 * in the URL ("=s96-c"); slides want more pixels than an avatar does. Any
 * other URL comes back unchanged.
 */
export function largePhoto(url: string | null): string | null {
  if (!url) return null;
  if (!/googleusercontent\.com\//.test(url)) return url;
  return /=s\d+(-c)?$/.test(url) ? url.replace(/=s\d+(-c)?$/, "=s800-c") : `${url}=s800-c`;
}

const intFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

export function fmtAsOf(d: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(d);
}

function fmtDay(d: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

const CRITERION_WORD: Record<RoiFields["successCriterionMet"], string> = {
  yes: "met",
  no: "not met",
  not_yet: "not yet evaluated",
};

const MEASUREMENT_WORD: Record<RoiFields["roiStatus"], string> = {
  not_yet_measurable: "not measurable yet",
  in_progress: "measuring now",
  complete: "measured",
};

function names(people: ShowcasePerson[]): string {
  return people.map((p) => p.displayName).join(", ") || "(nobody credited yet)";
}

function where(r: SnapshotRow): string {
  const dept = r.department ? DEPARTMENT_LABELS[r.department] : null;
  return [dept, r.teamName].filter(Boolean).join(" · ") || "(no department set)";
}

function impactLine(r: SnapshotRow): string | null {
  const bits: string[] = [];
  if (r.hoursPerYear != null) bits.push(`about ${fmtRoundHours(r.hoursPerYear)} hours a year (exact: ${intFmt.format(r.hoursPerYear)})`);
  if (r.beforeAfter) bits.push(`before → after: ${r.beforeAfter}`);
  if (r.yearOneRoi) bits.push(`year-one ROI ${r.yearOneRoi}`);
  if (r.payback) bits.push(`payback ${r.payback}`);
  return bits.length ? bits.join("; ") : null;
}

function recordBlock(r: SnapshotRow, origin: string, opts: { photos?: boolean } = {}): string[] {
  const out = [`#### ${r.title}`];
  out.push(`- Status: ${STATUS_LABELS[r.status]}${r.inProgram ? "" : " (community, outside the program's counts)"}`);
  out.push(`- Built by: ${names(r.people)}`);
  out.push(`- Where: ${where(r)}`);
  if (opts.photos) {
    for (const p of r.people) {
      const big = largePhoto(p.image);
      out.push(`- Photo of ${p.displayName}: ${big ?? "none in CaseSpace yet (they haven't signed in); get one from Slack or the Google directory"}`);
    }
  }
  const impact = impactLine(r);
  out.push(`- Impact: ${impact ?? (r.status === "confirmed_positive_roi" ? "confirmed by Kate; not a time-saved record, so no hours figure" : "not measured yet")}`);
  if (r.roiConfirmedAt) out.push(`- Confirmed by Kate: ${fmtDay(r.roiConfirmedAt)}`);
  if (r.successCriterion)
    out.push(`- Success criterion (${CRITERION_WORD[r.criterionMet]}): ${r.successCriterion}`);
  out.push(`- Measurement: ${MEASUREMENT_WORD[r.measurement]}`);
  if (r.status !== "confirmed_positive_roi" && r.gaps.length)
    out.push(`- Still open on the ROI checklist: ${r.gaps.join("; ")}`);
  out.push(`- What it does: ${r.description.replace(/\s+/g, " ").trim()}`);
  if (r.netImpact) out.push(`- Net impact, in the record's words: ${r.netImpact.replace(/\s+/g, " ")}`);
  else if (r.netImpactWithheld) out.push("- Net impact: left out here because it mentions money; read it on the record");
  out.push(`- Record: ${origin}/use-cases/${r.id}`);
  return out;
}

function shortLine(r: SnapshotRow, origin: string): string {
  const impact = r.hoursPerYear != null ? ` — about ${fmtRoundHours(r.hoursPerYear)} hours a year` : "";
  return `- ${r.title} (${STATUS_LABELS[r.status]}) — ${names(r.people)} — ${where(r)}${impact} — ${origin}/use-cases/${r.id}`;
}

/**
 * The whole snapshot as plain Markdown: headline numbers first, then what is
 * waiting on Kate, the spotlight, every confirmed win, and the people. Long
 * on purpose — it is written for a reader who cannot click through.
 */
export function snapshotMarkdown(s: Snapshot, origin: string): string {
  const L: string[] = [];
  const pct = (n: number, of: number) => `${Math.round((n / of) * 100)}%`;

  L.push("# CaseSpace program snapshot");
  L.push("");
  L.push(`Taken ${fmtAsOf(s.asOf)} from ${origin}/snapshot`);
  L.push("");
  L.push(
    "These numbers move every day while AI Leads add measurements and Kate confirms results. Take a fresh snapshot before using any number, and say what time it is from.",
  );
  L.push("");

  L.push("## Headline numbers");
  L.push("");
  L.push(`- Workflows documented (Qualified or better, in the program): ${s.documented} of ${s.targetDocumented} (${pct(s.documented, s.targetDocumented)} of the Dec 31 goal)`);
  L.push(`- Workflows with confirmed positive ROI (Kate's call): ${s.confirmed} of ${s.targetConfirmed} (${pct(s.confirmed, s.targetConfirmed)} of the Dec 31 goal)`);
  L.push(
    `- Hours given back: about ${fmtRoundHours(s.hours)} hours a year (exact sum: ${intFmt.format(s.hours)}), from the measured before and after of the ${s.hoursCounted} confirmed ${s.hoursCounted === 1 ? "workflow that saves" : "workflows that save"} time`,
  );
  L.push(`- People credited on documented workflows: ${s.builders.length}, across ${s.departments.length} departments`);
  L.push(`- AI Leads: ${s.leads.length}`);
  L.push(`- Workflows in the program: ${s.programTotal}${s.communityTotal ? `, plus ${s.communityTotal} community submission${s.communityTotal === 1 ? "" : "s"} outside the counts` : ""}`);
  L.push(
    `- If Kate confirmed every record that is ready to confirm right now: ${s.ifReadyConfirmed.confirmed} confirmed, about ${fmtRoundHours(s.ifReadyConfirmed.hours)} hours a year (arithmetic, not a forecast)`,
  );
  L.push("");

  L.push("## The pipeline (program records)");
  L.push("");
  L.push("| Stage | At this stage now | Reached it or beyond |");
  L.push("|---|---|---|");
  for (const st of STATUSES) L.push(`| ${STATUS_LABELS[st]} | ${s.byStatus[st]} | ${s.reached[st]} |`);
  L.push("");

  L.push("## Waiting on Kate");
  L.push("");
  L.push(`### Ready to confirm (${s.readyToConfirm.length})`);
  L.push("");
  L.push(s.readyToConfirm.length ? "Every ROI checklist item is done; confirming is Kate's step." : "None right now.");
  L.push("");
  for (const r of s.readyToConfirm) L.push(...recordBlock(r, origin), "");
  L.push(`### Numbers in, ROI checklist still open (${s.numbersIn.length})`);
  L.push("");
  L.push(s.numbersIn.length ? "Kate can confirm these too: open items show her a warning, never a block." : "None right now.");
  L.push("");
  for (const r of s.numbersIn) L.push(...recordBlock(r, origin), "");
  L.push(`### Measured, but at a status before Launched (${s.measuredEarly.length})`);
  L.push("");
  L.push(s.measuredEarly.length ? "These have an after-measurement, but the owner needs to move them to Launched (and Kate to Qualified) before they can count." : "None right now.");
  L.push("");
  for (const r of s.measuredEarly) L.push(shortLine(r, origin));
  if (s.measuredEarly.length) L.push("");

  L.push(`## In the spotlight (${s.featured.length}, in the order an admin picked)`);
  L.push("");
  for (const r of s.featured) L.push(...recordBlock(r, origin, { photos: true }), "");

  L.push(`## Every confirmed win (${s.confirmedWins.length}, newest first)`);
  L.push("");
  for (const r of s.confirmedWins) L.push(...recordBlock(r, origin, { photos: true }), "");

  L.push(`## Qualified, ROI not yet confirmed (${s.qualifiedNotConfirmed.length})`);
  L.push("");
  for (const r of s.qualifiedNotConfirmed) {
    const open = r.gaps.length ? ` — still open: ${r.gaps.join("; ")}` : " — nothing open";
    L.push(`${shortLine(r, origin)}${open}`);
  }
  L.push("");

  L.push(`## Still on the way: before the Qualified gate (${s.beforeQualified.length})`);
  L.push("");
  for (const r of s.beforeQualified) L.push(shortLine(r, origin));
  L.push("");

  if (s.community.length) {
    L.push(`## Community submissions, outside the counts (${s.community.length})`);
    L.push("");
    for (const r of s.community) L.push(shortLine(r, origin));
    L.push("");
  }

  L.push("## Where AI is working (documented workflows by department)");
  L.push("");
  L.push("| Department | Documented | Confirmed ROI |");
  L.push("|---|---|---|");
  for (const d of s.departments) L.push(`| ${DEPARTMENT_LABELS[d.department]} | ${d.documented} | ${d.confirmed} |`);
  L.push("");

  L.push(`## The AI Leads (${s.leads.length}, alphabetical)`);
  L.push("");
  for (const l of s.leads) {
    const teams = l.teams.length ? ` — ${l.teams.join(", ")}` : "";
    const state = l.state === "assigned" ? "" : ` (${l.state} on the roster)`;
    const photo = largePhoto(l.image);
    L.push(`- ${l.name}${state} — ${DEPARTMENT_LABELS[l.department]}${teams} — photo: ${photo ?? "none in CaseSpace yet"}`);
  }
  L.push("");

  L.push(`## Everyone credited on a documented workflow (${s.builders.length}, alphabetical)`);
  L.push("");
  L.push(s.builders.map((p) => p.displayName).join(", "));
  L.push("");

  L.push("## How to read these numbers");
  L.push("");
  L.push("- Documented means Kate passed the workflow through the Qualified gate: it is launched, in real use, and documented. That is the 45.");
  L.push("- Confirmed positive ROI means the workflow has a measured before and after and Kate confirmed the result. That is the 15.");
  L.push("- The hours count only confirmed workflows that save time, from their measured before-and-after fields, never from prose. Workflows measured in outcomes or revenue are confirmed wins without an hours figure.");
  L.push("- No dollar figures: CaseSpace measures in hours, counts and rates.");
  L.push("- Nothing here is a ranking. Wins are newest first; people are alphabetical.");
  return L.join("\n");
}
