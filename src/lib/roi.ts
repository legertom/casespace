/**
 * Kate's ROI method, as arithmetic.
 *
 *   ROI = (value created − project cost) ÷ project cost × 100
 *   payback = build cost ÷ monthly net value
 *
 * Everything here is in hours. The workshop prices time at one flat rate,
 * and at one rate the rate cancels out of the ratio: a workflow that saves
 * 108 hours a year against an 80-hour build is 35% whether an hour is worth
 * $75 or $200. That is what lets CaseSpace show the percentage Kate teaches
 * without a dollar figure anywhere in the product. It is also an assumption
 * worth stating — an hour of build time and an hour of saved time are
 * treated as worth the same, which is exactly what the workshop does.
 *
 * Only time-saved cases compute. A revenue case is counts and rates (a win
 * rate moving from 50% to 55%); turning that into a percentage needs a deal
 * value, and deal values are dollars. Those belong in Kate's confirmation
 * note, which is admin-only and allowed to carry them.
 *
 * An outcome case never computes either. Its measure is something like how
 * long a case stays open, and 5.5 days of a case sitting open is not 5.5
 * hours of anyone's time. Until 2026-12 the form only offered time saved and
 * revenue, so an elapsed-time measure got typed in as hours and came out as
 * a confident, meaningless ROI. An outcome is reported as the change in its
 * own unit — see outcomeChange() below.
 *
 * One function feeds the form, the record page, the proposal card, and the
 * Coach's calculator tool, so all four show the same number. The worked
 * examples in `roi.test.ts` are the training module's own, and they are the
 * contract: 35% / 440% / 900% / −20% must reproduce exactly.
 */
import { roiComplete, type RoiFields, type UcStatus } from "./domain";

/** Appended only: array order is the Postgres enum order. */
export const VALUE_TYPES = ["time_saved", "revenue", "outcome"] as const;
export type ValueType = (typeof VALUE_TYPES)[number];

/** The order the form and the record page offer them in — not the enum's. */
export const VALUE_TYPE_CHOICES: readonly ValueType[] = [
  "time_saved",
  "outcome",
  "revenue",
];

/**
 * Said under "What you're measuring" on a time-saved record whose measure
 * reads like elapsed time (looksLikeElapsedTime), beside a switch to Outcome.
 */
export const ELAPSED_TIME_NUDGE =
  "That sounds like how long something takes end to end, not hours people spend on it. A case open 5.5 days isn't 5.5 hours of anyone's time — if that's what this measures, it's an outcome.";

export const VALUE_TYPE_LABELS: Record<ValueType, string> = {
  time_saved: "Time saved",
  revenue: "Revenue",
  outcome: "Outcome",
};

/** One sentence each, for the form's choice and the Coach's explanation. */
export const VALUE_TYPE_DESCRIPTIONS: Record<ValueType, string> = {
  time_saved:
    "Hands-on hours people spend: the workflow gives them back, or covers work nobody had hours for. Not how long something takes end to end. Measured in hours per period.",
  revenue:
    "The workflow helps win, keep, or grow business. Measured as a rate — win rate, renewal rate, deal size.",
  outcome:
    "The workflow changes how long something takes end to end, or how often it goes right — days a case stays open, the same-day resolution rate. Measured in its own unit, before and after. No hours ROI.",
};

export const BASELINE_PERIODS = ["week", "month", "quarter", "year"] as const;
export type BaselinePeriod = (typeof BASELINE_PERIODS)[number];

export const PERIODS_PER_YEAR: Record<BaselinePeriod, number> = {
  week: 52,
  month: 12,
  quarter: 4,
  year: 1,
};

/** The self-paced version of Kate's workshop. Linked from the form and the Coach. */
export const ROI_TRAINING_URL = "https://roi-wksp.vercel.app";

/**
 * The unit a value type fixes, or null when the person writes their own —
 * "not sure yet", and an outcome, whose unit carries its own basis ("days
 * per case", "% of tickets").
 */
export function baselineUnitFor(valueType: ValueType | null | undefined): string | null {
  if (valueType === "time_saved") return "hours";
  if (valueType === "revenue") return "%";
  return null;
}

/**
 * The unit to store when a record's value type changes and nobody sent a
 * unit with it — the record page edits the type on its own. A fixed type
 * always carries its own unit. Moving to a free one drops the unit the old
 * type fixed ("hours" must not follow a record into Outcome) and keeps
 * anything the person wrote themselves.
 */
export function unitAfterTypeChange(
  prevType: ValueType | null | undefined,
  nextType: ValueType | null | undefined,
  unit: string | null | undefined,
): string | null {
  const fixed = baselineUnitFor(nextType);
  if (fixed) return fixed;
  const kept = unit?.trim() || null;
  return kept !== null && kept === baselineUnitFor(prevType) ? null : kept;
}

/**
 * The baseline period, where the value type has one. Revenue is a rate and
 * an outcome's unit carries its own basis ("days per case"), so neither
 * keeps a period — a leftover "month" would print as "2 days per case per
 * month". Not sure yet keeps whatever was said.
 */
export function periodFor(
  valueType: ValueType | null | undefined,
  period: BaselinePeriod | null | undefined,
): BaselinePeriod | null {
  if (valueType === "revenue" || valueType === "outcome") return null;
  return period ?? null;
}

export interface RoiInputs {
  valueType: ValueType | null | undefined;
  /** Hours per period, before. */
  baselineValue: number | null | undefined;
  baselinePeriod: BaselinePeriod | null | undefined;
  /** Hours per period, after — expected or actual, the caller decides which. */
  afterValue: number | null | undefined;
  buildHours: number | null | undefined;
  /** Applies from year two. Absent means none. */
  maintenanceHoursPerYear?: number | null;
}

export interface RoiFigures {
  hoursSavedPerPeriod: number;
  hoursSavedPerYear: number;
  hoursSavedPerMonth: number;
  buildHours: number;
  maintenanceHoursPerYear: number;
  yearOneNetHours: number;
  yearOneRoiPct: number;
  /** Months until the build is paid back; null when it never is. */
  paybackMonths: number | null;
  /** Year two against maintenance alone; null when there is no recurring cost to divide by. */
  yearTwoRoiPct: number | null;
  twoYearRoiPct: number;
}

/** What is missing, in the order the form asks for it. */
export type RoiMissing =
  | "value_type"
  | "revenue_case"
  | "outcome_case"
  | "baseline"
  | "period"
  | "after"
  | "build_hours";

export const ROI_MISSING_TEXT: Record<RoiMissing, string> = {
  value_type: "Pick what kind of value this creates first.",
  revenue_case:
    "Only time-saved cases compute a percentage. A revenue case is reported as counts and rates.",
  outcome_case:
    "Only time-saved cases compute a percentage. An outcome case is reported as the change in its own measure — 5.5 to 2 days per case, say — never as hours saved: days a case stays open are not hours anyone spent.",
  baseline: "Needs a baseline — the hands-on hours it takes today.",
  period: "Needs a period for the baseline — per week, month, quarter, or year.",
  after: "Needs the after-value — the hours it takes with the workflow.",
  build_hours: "Needs the build hours, more than zero.",
};

export type RoiResult =
  | { ok: true; figures: RoiFigures }
  | { ok: false; reason: RoiMissing };

export function calculateRoi(i: RoiInputs): RoiResult {
  if (!i.valueType) return { ok: false, reason: "value_type" };
  if (i.valueType === "revenue") return { ok: false, reason: "revenue_case" };
  if (i.valueType === "outcome") return { ok: false, reason: "outcome_case" };
  if (i.baselineValue == null) return { ok: false, reason: "baseline" };
  if (!i.baselinePeriod) return { ok: false, reason: "period" };
  if (i.afterValue == null) return { ok: false, reason: "after" };
  if (i.buildHours == null || i.buildHours <= 0)
    return { ok: false, reason: "build_hours" };

  const buildHours = i.buildHours;
  const maintenanceHoursPerYear = i.maintenanceHoursPerYear ?? 0;
  const hoursSavedPerPeriod = i.baselineValue - i.afterValue;
  const hoursSavedPerYear =
    hoursSavedPerPeriod * PERIODS_PER_YEAR[i.baselinePeriod];
  const hoursSavedPerMonth = hoursSavedPerYear / 12;

  const yearOneNetHours = hoursSavedPerYear - buildHours;
  const yearOneRoiPct = (yearOneNetHours / buildHours) * 100;
  const paybackMonths =
    hoursSavedPerMonth > 0 ? buildHours / hoursSavedPerMonth : null;
  const yearTwoRoiPct =
    maintenanceHoursPerYear > 0
      ? ((hoursSavedPerYear - maintenanceHoursPerYear) /
          maintenanceHoursPerYear) *
        100
      : null;
  const twoYearCost = buildHours + maintenanceHoursPerYear;
  const twoYearRoiPct = ((2 * hoursSavedPerYear - twoYearCost) / twoYearCost) * 100;

  return {
    ok: true,
    figures: {
      hoursSavedPerPeriod,
      hoursSavedPerYear,
      hoursSavedPerMonth,
      buildHours,
      maintenanceHoursPerYear,
      yearOneNetHours,
      yearOneRoiPct,
      paybackMonths,
      yearTwoRoiPct,
      twoYearRoiPct,
    },
  };
}

/** The ROI columns on a record, as the queries return them. */
export interface RoiRecordFields {
  valueType: ValueType | null;
  baselineValue: number | null;
  baselinePeriod: BaselinePeriod | null;
  /** The expected after-value, entered at launch. */
  expectedValue: number | null;
  /** The actual after-value, entered on the revisit date. */
  postValue: number | null;
  buildHours: number | null;
  maintenanceHoursPerYear: number | null;
}

/** Kate's step 2: what the plan says the workflow is worth. */
export function expectedRoi(uc: RoiRecordFields): RoiResult {
  return calculateRoi({ ...uc, afterValue: uc.expectedValue });
}

/** Kate's step 4: what the measurement says it was worth. */
export function actualRoi(uc: RoiRecordFields): RoiResult {
  return calculateRoi({ ...uc, afterValue: uc.postValue });
}

// ---------------------------------------------------------------------------
// Formatting — one spelling of each number, everywhere it appears
// ---------------------------------------------------------------------------

const MINUS = "−";

export function fmtPct(pct: number): string {
  const r = Math.round(pct);
  return r < 0 ? `${MINUS}${Math.abs(r)}%` : `${r}%`;
}

/** Mirrors the training module's wording, so the two agree on "about 9 months". */
export function fmtPayback(months: number | null): string {
  if (months === null || !Number.isFinite(months)) return "never";
  if (months < 1) return "under a month";
  const r = Math.round(months);
  if (r === 1) return "about 1 month";
  if (r > 36) return "over 3 years";
  return `about ${r} months`;
}

const hoursFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

export function fmtHours(hours: number): string {
  const n = hoursFmt.format(Math.abs(hours));
  const sign = hours < 0 ? MINUS : "";
  return `${sign}${n} ${n === "1" ? "hour" : "hours"}`;
}

/** "90" for a baseline of 10 and an after of 1. Null without both. */
export function pctRemoved(
  baseline: number | null | undefined,
  after: number | null | undefined,
): number | null {
  if (baseline == null || after == null || baseline <= 0) return null;
  return ((baseline - after) / baseline) * 100;
}

/**
 * One line, the way the module's worksheet says it. Payback always sits
 * beside ROI: 35% with a nine-month payback reads very differently from 35%
 * with a three-year one.
 */
export function roiReadoutLine(
  f: RoiFigures,
  label: "Expected" | "Actual",
): string {
  const parts = [
    `${label} ROI, year one: ${fmtPct(f.yearOneRoiPct)}`,
    `payback ${fmtPayback(f.paybackMonths)}`,
  ];
  if (f.yearTwoRoiPct !== null) parts.push(`year two ${fmtPct(f.yearTwoRoiPct)}`);
  return parts.join(" · ");
}

/**
 * A net-impact sentence written from the numbers — a template a person
 * edits, never a claim the software makes on its own. Spelled out in hours
 * so it can go on an open surface.
 */
export function netImpactDraft(f: RoiFigures): string {
  const saved = f.hoursSavedPerMonth;
  const build = `${hoursFmt.format(f.buildHours)}-hour build`;
  if (saved <= 0) {
    return `Takes about ${fmtHours(-saved)} more a month than before, against an ${build}. Year-one ROI ${fmtPct(f.yearOneRoiPct)}.`;
  }
  const sentences = [
    `Saves about ${fmtHours(saved)} a month, ${fmtHours(f.hoursSavedPerYear)} a year.`,
    f.paybackMonths === null
      ? `The ${build} does not pay back at this rate.`
      : `The ${build} pays back in ${fmtPayback(f.paybackMonths)}.`,
    `Year-one ROI ${fmtPct(f.yearOneRoiPct)}.`,
  ];
  if (f.yearTwoRoiPct !== null) {
    sentences.push(
      `Year two, after ${fmtHours(f.maintenanceHoursPerYear)} of maintenance: ${fmtPct(f.yearTwoRoiPct)}.`,
    );
  }
  return sentences.join(" ");
}

// ---------------------------------------------------------------------------
// Outcomes — a measure in its own unit, never hours saved
// ---------------------------------------------------------------------------

/**
 * Which way the plan says an outcome should move, read from the expected
 * value: below the baseline means lower is better (days a case stays open),
 * above means higher is better (same-day resolution rate). Null when the
 * plan doesn't say. Inferred rather than asked — one less field, and the
 * expected value is the person's own statement of intent.
 */
export type OutcomeDirection = "lower" | "higher";

export function outcomeDirection(
  baseline: number | null | undefined,
  expected: number | null | undefined,
): OutcomeDirection | null {
  if (baseline == null || expected == null || expected === baseline) return null;
  return expected < baseline ? "lower" : "higher";
}

export interface OutcomeChange {
  before: number;
  after: number;
  /** after − before, in the measure's own unit. */
  delta: number;
  /** The change as a share of the baseline, signed; null when the baseline is zero. */
  pctChange: number | null;
  /**
   * True when it moved the way the plan said, false when it didn't (no
   * change included). Null when the plan doesn't say which way is better.
   * A reading, not a verdict: whether the outcome is positive stays the
   * human's call, on isPositive.
   */
  onPlan: boolean | null;
}

export function outcomeChange(
  baseline: number | null | undefined,
  after: number | null | undefined,
  expected?: number | null,
): OutcomeChange | null {
  if (baseline == null || after == null) return null;
  const delta = after - baseline;
  const pctChange = baseline !== 0 ? (delta / Math.abs(baseline)) * 100 : null;
  const dir = outcomeDirection(baseline, expected);
  const onPlan = dir === null ? null : dir === "lower" ? delta < 0 : delta > 0;
  return { before: baseline, after, delta, pctChange, onPlan };
}

/** Kate's step 2 for an outcome: baseline → expected. Null unless it is an outcome case. */
export function expectedChange(uc: RoiRecordFields): OutcomeChange | null {
  if (uc.valueType !== "outcome") return null;
  return outcomeChange(uc.baselineValue, uc.expectedValue, uc.expectedValue);
}

/** Kate's step 4 for an outcome: baseline → actual, read against the plan. */
export function actualChange(uc: RoiRecordFields): OutcomeChange | null {
  if (uc.valueType !== "outcome") return null;
  return outcomeChange(uc.baselineValue, uc.postValue, uc.expectedValue);
}

const measureFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function isPercentUnit(unit: string | null | undefined): boolean {
  return /^%/.test(unit?.trim() ?? "");
}

/** "5.5 days per case", "40%", or the bare number without a unit. */
export function fmtMeasure(value: number, unit: string | null | undefined): string {
  const n = measureFmt.format(value);
  const u = unit?.trim() ?? "";
  if (!u) return n;
  return isPercentUnit(u) ? `${n}${u}` : `${n} ${u}`;
}

/**
 * "64% lower", "20 points higher" for a rate, "no change". A rate's change
 * is spoken in points — 40% to 60% is 20 points, not "50% higher", which
 * reads like a different claim.
 */
export function outcomeChangePhrase(
  c: OutcomeChange,
  unit: string | null | undefined,
): string {
  if (c.delta === 0) return "no change";
  const way = c.delta < 0 ? "lower" : "higher";
  if (isPercentUnit(unit)) {
    const pts = measureFmt.format(Math.abs(c.delta));
    return `${pts} ${pts === "1" ? "point" : "points"} ${way}`;
  }
  if (c.pctChange === null) {
    return `${fmtMeasure(Math.abs(c.delta), unit)} ${way}`;
  }
  return `${Math.round(Math.abs(c.pctChange))}% ${way}`;
}

/** "5.5 → 2 days per case (64% lower)"; a rate keeps its sign on both sides. */
export function fmtOutcomeChange(
  c: OutcomeChange,
  unit: string | null | undefined,
): string {
  const before = isPercentUnit(unit)
    ? fmtMeasure(c.before, unit)
    : measureFmt.format(c.before);
  return `${before} → ${fmtMeasure(c.after, unit)} (${outcomeChangePhrase(c, unit)})`;
}

/**
 * A net-impact sentence for an outcome — a template the person edits, the
 * outcome sibling of netImpactDraft(). Its own unit, no hours, no ROI.
 */
export function outcomeImpactDraft(
  c: OutcomeChange,
  unit: string | null | undefined,
  metric?: string | null,
): string {
  const what = metric?.trim()
    ? metric.trim().replace(/^./, (ch) => ch.toUpperCase())
    : "The measure";
  const from = fmtMeasure(c.before, unit);
  const to = fmtMeasure(c.after, unit);
  if (c.delta === 0) return `${what}: unchanged at ${to}.`;
  return `${what}: from ${from} to ${to}, ${outcomeChangePhrase(c, unit)}.`;
}

/**
 * Does a time-saved measure read like elapsed time — how long something
 * takes end to end — rather than hands-on hours? The form and the record
 * page ask about it when it does: a nudge toward Outcome, never a block.
 * Words that say "hands-on" win over the elapsed-time words, so "hours
 * agents spend on each case" stays quiet, and a period ("hours per week")
 * is a rate, not a duration, so it is dropped before looking.
 */
const PERIOD_PHRASE = /\b(per|a|an|each|every)\s+(day|week|month|quarter|year)\b/g;
const HANDS_ON =
  /\b(hands[- ]on|effort|spends?|spent|person[- ]hours?|staff hours?|labou?r hours?|working hours?)\b/;
const ELAPSED =
  /\b(days?|weeks?|calendar|elapsed|turn[- ]?around|cycle[- ]time|lead[- ]time|time[- ]to[- ]\w+|stays? open|open for|wait(ing)?( time)?|queue( time)?|sla|aging|age of|resolution time|response time|backlog age)\b/;

export function looksLikeElapsedTime(
  metric: string | null | undefined,
  unit?: string | null,
): boolean {
  const text = `${metric ?? ""} ${unit ?? ""}`
    .toLowerCase()
    .replace(PERIOD_PHRASE, " ");
  if (!text.trim()) return false;
  if (HANDS_ON.test(text)) return false;
  return ELAPSED.test(text);
}

// ---------------------------------------------------------------------------
// The three steps
// ---------------------------------------------------------------------------

/**
 * Kate's method as the form and the record page present it:
 *   1. Before you build — the plan (baseline, how you'll measure)
 *   2. At launch — expected ROI (build hours, expected after, revisit date)
 *   3. On the revisit date — actual ROI
 * All three are always shown; this says which one opens first. A record
 * that already has an actual number opens on it, whatever its status or
 * dates say: the measurement is what a reader — or an admin arriving from
 * the "scored" bell — came to see, and at Launched it used to sit folded
 * shut under step 2.
 */
export type RoiStep = 1 | 2 | 3;

export const ROI_STEP_TITLES: Record<RoiStep, string> = {
  1: "Before you build — the plan",
  2: "At launch — expected ROI",
  3: "On the revisit date — actual ROI",
};

export function roiStepFor(args: {
  status: UcStatus;
  /** YYYY-MM-DD, or null. */
  revisitOn: string | null | undefined;
  /** YYYY-MM-DD. */
  today: string;
  /** The actual after-value, when the caller has the record to hand. */
  postValue?: number | null;
}): RoiStep {
  const { status, revisitOn, today } = args;
  if (args.postValue != null) return 3;
  if (status === "qualified" || status === "confirmed_positive_roi") return 3;
  if (revisitOn && revisitOn <= today) return 3;
  if (status === "in_testing" || status === "launched") return 2;
  return 1;
}

/**
 * Which Coach door the record page offers on ROI, if any.
 *
 * - `score`: the ROI checklist is incomplete, so the Coach walks the owner
 *   through Kate's method from wherever the record stands and proposes the
 *   update. Any status — a plan can be scored before the build.
 * - `review`: the checklist is complete, so the Coach checks it against the
 *   confirmation bar and writes the Kate-ready packet.
 * - null: nothing to do (confirmed), or the viewer cannot edit the record —
 *   the Coach's proposal would land on a click they are not allowed to make.
 */
export type RoiCoachAction = "score" | "review";

export function roiCoachAction(
  uc: RoiFields & { status: UcStatus },
  editable: boolean,
): RoiCoachAction | null {
  if (!editable) return null;
  if (uc.status === "confirmed_positive_roi") return null;
  return roiComplete(uc) ? "review" : "score";
}

/**
 * The record has an actual result to show: hours a year for time saved, a
 * before → after for an outcome, a measured after-value for revenue. The
 * checklist ticks and the verdict are separate (roiGaps); this is only "has
 * anyone worked the number out".
 */
export function roiWorkedOut(uc: RoiRecordFields): boolean {
  switch (uc.valueType) {
    case "time_saved":
      return actualRoi(uc).ok;
    case "outcome":
      return actualChange(uc) !== null;
    case "revenue":
      return uc.postValue != null;
    default:
      return false;
  }
}

/**
 * The big "Score the ROI with the Coach" band at the top of a record page:
 * the record is live (Launched or Qualified) but nobody has worked its ROI
 * out. Like the Launched button (offersLaunchButton), it is for the record's
 * own people, who can act on it; everyone else keeps the ordinary button.
 */
export function offersRoiButton(
  uc: RoiRecordFields & { status: UcStatus },
  viewer: { mine: boolean; editable: boolean },
): boolean {
  return (
    viewer.mine &&
    viewer.editable &&
    (uc.status === "launched" || uc.status === "qualified") &&
    !roiWorkedOut(uc)
  );
}

/**
 * Kate's step 6: the revisit date has passed and nothing was measured. A
 * confirmed record is done, whatever its dates say. The answer is a measured
 * number, a new revisit date, or a decision to decommission — never a blank.
 */
export function isRevisitDue(
  uc: {
    status: UcStatus;
    revisitOn: string | null;
    postValue: number | null;
  },
  today: string,
): boolean {
  if (uc.status === "confirmed_positive_roi") return false;
  if (!uc.revisitOn || uc.revisitOn > today) return false;
  return uc.postValue === null;
}
