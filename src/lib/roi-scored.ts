/**
 * ROI scored: a program record at Launched or Qualified with an actual
 * after-value on it. Someone has measured the workflow, and the people who
 * decide the 15 have a number to look at. Pure, like ready-to-confirm, so
 * the rule, the bell's trigger and its audience are unit-tested rather than
 * inferred from a server action.
 *
 * This exists because "ready to confirm" turned out to be too late and too
 * narrow to be the only word admins get. It needs Qualified plus all ten
 * checklist items, and on 2026-12-02 production showed what that misses: two
 * of one lead's three scored records went Launched → Confirmed without ever
 * being Qualified, three Qualified records had numbers in but a tick
 * missing, and a ready record whose numbers were revised rang nothing,
 * because it was "still ready". Kate heard about none of it from Casespace.
 *
 * So this bell is about the *numbers*, not the checklist:
 *
 * - Launched counts, because that is where leads score and where Kate
 *   confirms from as often as not.
 * - A tick missing does not hold it back. The checklist is what "ready" is
 *   for; this only asks whether there is an actual number.
 * - A change rings again. A revised measurement is news to whoever is about
 *   to confirm the old one.
 *
 * Program records only, like every other admin bell: community work reaches
 * admins as a dashboard count (see new-use-case-notifications).
 *
 * Derived, never stored — the same reasoning as ready to confirm. The trail
 * row (`actualRoiLine`) is the one thing written down, so the record's
 * Activity shows the measurement arriving and changing.
 */
import {
  adminsToTell,
  readyToConfirmBell,
  type ReadinessFields,
} from "./ready-to-confirm";
import {
  calculateRoi,
  fmtHours,
  fmtOutcomeChange,
  fmtPayback,
  fmtPct,
  outcomeChange,
  type BaselinePeriod,
  type ValueType,
} from "./roi";

/** Readiness, plus the rest of what the actual-ROI readout is computed from. */
export interface ScoredFields extends ReadinessFields {
  valueType: ValueType | null;
  baselineUnit: string | null;
  baselinePeriod: BaselinePeriod | null;
  buildHours: number | null;
  maintenanceHoursPerYear: number | null;
}

export function isScored(uc: ScoredFields): boolean {
  return (
    uc.inProgram &&
    (uc.status === "launched" || uc.status === "qualified") &&
    uc.postValue !== null
  );
}

/**
 * The inputs to the actual ROI — everything the record's readout is computed
 * from, and nothing else. The expected after-value is the plan, not the
 * measurement. The net-impact sentence, the method and the three verdict
 * fields are prose and ticks: fixing a typo must not ring anyone, and the
 * ticks are what "ready to confirm" already watches.
 */
const ACTUAL_ROI_INPUTS = [
  "valueType",
  "baselineValue",
  "baselineUnit",
  "baselinePeriod",
  "postValue",
  "buildHours",
  "maintenanceHoursPerYear",
] as const satisfies readonly (keyof ScoredFields)[];

export function actualRoiChanged(
  before: ScoredFields,
  after: ScoredFields,
): boolean {
  return ACTUAL_ROI_INPUTS.some((k) => before[k] !== after[k]);
}

const numFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/**
 * The measurement as one line, for the Activity trail — or null when the
 * record has no actual after-value. Hours and percentages only, so it can sit
 * on an open surface.
 *
 * A time-saved case reads as the readout does (year-one ROI, payback, hours
 * a year). An outcome reads as its change, in its own unit and never in
 * hours: "5.5 → 2 days per case (64% lower)". Anything else — a revenue
 * rate, an untyped record, a time-saved case still missing an input — has
 * no percentage to show, so it reads as before and after in the record's
 * own unit.
 */
export function actualRoiLine(uc: ScoredFields): string | null {
  if (uc.postValue === null) return null;
  if (uc.valueType === "outcome") {
    const c = outcomeChange(uc.baselineValue, uc.postValue);
    if (c) return fmtOutcomeChange(c, uc.baselineUnit);
  }
  const roi = calculateRoi({ ...uc, afterValue: uc.postValue });
  if (roi.ok) {
    const f = roi.figures;
    return [
      `${fmtPct(f.yearOneRoiPct)} in year one`,
      `payback ${fmtPayback(f.paybackMonths)}`,
      `${fmtHours(f.hoursSavedPerYear)} saved a year`,
    ].join(" · ");
  }
  const unit = uc.baselineUnit?.trim() ? ` ${uc.baselineUnit.trim()}` : "";
  const per = uc.baselinePeriod ? ` per ${uc.baselinePeriod}` : "";
  const after = `${numFmt.format(uc.postValue)}${unit}${per}`;
  return uc.baselineValue === null
    ? `${after}, no baseline`
    : `${numFmt.format(uc.baselineValue)} to ${after}`;
}

/** The two bells a record's ROI can ring. One row per admin per record, across both. */
export const ROI_BELL_KINDS = ["ready_to_confirm", "roi_scored"] as const;
export type RoiBellKind = (typeof ROI_BELL_KINDS)[number];

export interface RoiBellInput {
  /** The record as it stood before the write. */
  before: ScoredFields;
  /** The record as the write left it — read back from the saved row. */
  after: ScoredFields;
  /** Who made the write. Never told about their own doing. */
  actorId: string;
  /** Every admin's user id; unlinked or missing ones arrive as null. */
  adminUserIds: readonly (string | null | undefined)[];
}

/**
 * What one write does to the bell, for both ROI kinds at once.
 *
 * - "ring": replace every ROI row the record has (either kind) with one
 *   fresh, unread row per recipient. Never two bells for one write, and
 *   never two rows for one record: an admin holds at most one, carrying the
 *   most specific thing that is true.
 *   - `ready_to_confirm` when this write made the record ready. It outranks
 *     scored, the way a mention outranks a reply: the write that completes
 *     the checklist usually also puts the last number in.
 *   - `roi_scored` when the record is scored after this write and either was
 *     not before (the number went in, or a record that already had one was
 *     launched or brought into the program) or its numbers changed. That
 *     includes a ready record whose numbers were revised — the gap the
 *     ready bell left, since it stays quiet while a record is "still ready".
 * - "settle": mark unread rows of these kinds read. Leaving scored
 *   (confirmed, demoted, the number removed, out of the program) settles
 *   both — a record that is not scored cannot be ready. Leaving ready while
 *   still scored settles only the ready rows: the request for a decision is
 *   withdrawn, the number is still there.
 * - null: nothing about the record's ROI moved.
 */
export type RoiBellPlan =
  | { kind: "ring"; notification: RoiBellKind; recipients: string[] }
  | { kind: "settle"; notifications: readonly RoiBellKind[] }
  | null;

export function roiBell(input: RoiBellInput): RoiBellPlan {
  const ready = readyToConfirmBell(input);
  if (ready?.kind === "ring") {
    return {
      kind: "ring",
      notification: "ready_to_confirm",
      recipients: ready.recipients,
    };
  }
  const was = isScored(input.before);
  const is = isScored(input.after);
  if (is && (!was || actualRoiChanged(input.before, input.after))) {
    return {
      kind: "ring",
      notification: "roi_scored",
      recipients: adminsToTell(input.actorId, input.adminUserIds),
    };
  }
  if (was && !is) return { kind: "settle", notifications: ROI_BELL_KINDS };
  if (ready?.kind === "settle") {
    return { kind: "settle", notifications: ["ready_to_confirm"] };
  }
  return null;
}
