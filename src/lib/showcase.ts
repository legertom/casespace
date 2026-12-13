/**
 * The showcase home page, as arithmetic and ordering — pure, so the rules
 * that make it honest are tested rather than eyeballed:
 *
 * - The hours total adds only confirmed, time-saved records, from the
 *   structured before/after fields (actualRoi), never from prose. Prose
 *   notes disagree with each other; the fields are what the record page
 *   shows too, so the two can never tell different stories.
 * - Featured order is the order an admin picked. Nothing here ranks
 *   records or people by a number — no leaderboard, by construction.
 * - People are listed alphabetically, once each, with no counts.
 * - A net-impact sentence carrying a dollar figure never reaches an open
 *   surface (hasDollarFigure).
 */
import {
  DEPARTMENTS,
  countsTowardDocumented,
  type Department,
  type UcStatus,
} from "./domain";
import {
  PERIODS_PER_YEAR,
  actualChange,
  actualRoi,
  fmtOutcomeChange,
  type BaselinePeriod,
  type RoiRecordFields,
} from "./roi";

/** The app_settings key holding the featured list: an ordered array of ids. */
export const FEATURED_SETTING_KEY = "featured_use_cases";

/** More than this and "featured" stops meaning anything. */
export const MAX_FEATURED = 6;

export interface ShowcasePerson {
  displayName: string;
  personId: string | null;
  userId: string | null;
  /** Google profile photo, when the person has signed in. */
  image: string | null;
}

export interface ShowcaseRecord extends RoiRecordFields {
  id: string;
  title: string;
  description: string;
  status: UcStatus;
  department: Department | null;
  teamName: string | null;
  inProgram: boolean;
  roiConfirmedAt: Date | null;
  baselineUnit: string | null;
  baselineMetric: string | null;
  netImpactStatement: string | null;
  authors: ShowcasePerson[];
}

/** Hours a year a record gives back, from its measured after-value; null when it can't say. */
export function hoursSavedPerYear(uc: RoiRecordFields): number | null {
  if (uc.valueType !== "time_saved") return null;
  const r = actualRoi(uc);
  if (!r.ok || r.figures.hoursSavedPerYear <= 0) return null;
  return r.figures.hoursSavedPerYear;
}

/** "about 1,500" — rounded so a headline never pretends to single-hour precision. */
export function roundHours(n: number): number {
  if (n < 100) return Math.round(n / 5) * 5;
  if (n < 1000) return Math.round(n / 10) * 10;
  return Math.round(n / 100) * 100;
}

const intFmt = new Intl.NumberFormat("en-US");

export function fmtRoundHours(n: number): string {
  return intFmt.format(roundHours(n));
}

/**
 * The company-wide total: confirmed, in-program, time-saved records only.
 * `counted` says how many records it rests on, so the page can say so.
 */
export function hoursGivenBack(records: ShowcaseRecord[]): {
  hours: number;
  counted: number;
} {
  let hours = 0;
  let counted = 0;
  for (const r of records) {
    if (r.status !== "confirmed_positive_roi" || !r.inProgram) continue;
    const h = hoursSavedPerYear(r);
    if (h == null) continue;
    hours += h;
    counted++;
  }
  return { hours, counted };
}

/** The featured records in the admin's order; ids that no longer resolve drop out. */
export function orderFeatured<T extends { id: string }>(
  featuredIds: readonly string[],
  records: readonly T[],
): T[] {
  const byId = new Map(records.map((r) => [r.id, r]));
  const out: T[] = [];
  const seen = new Set<string>();
  for (const id of featuredIds) {
    const r = byId.get(id);
    if (r && !seen.has(id)) {
      out.push(r);
      seen.add(id);
    }
    if (out.length === MAX_FEATURED) break;
  }
  return out;
}

/** Add or remove an id, keeping the admin's order and the cap. */
export function toggleFeatured(
  current: readonly string[],
  id: string,
  on: boolean,
): string[] {
  const without = current.filter((x) => x !== id);
  if (!on) return without;
  return [...without, id].slice(-MAX_FEATURED);
}

/** Read the stored setting defensively — it is JSON someone could have hand-edited. */
export function parseFeatured(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((x): x is string => typeof x === "string");
}

function personKey(p: ShowcasePerson): string {
  return p.personId
    ? `p:${p.personId}`
    : p.userId
      ? `u:${p.userId}`
      : `n:${p.displayName.trim().toLowerCase()}`;
}

/**
 * Everyone credited on the given records, once each, alphabetically. A photo
 * found on any of their credits is kept. No counts — a wall of names, not a
 * table of who did most.
 */
export function peopleBehind(records: ShowcaseRecord[]): ShowcasePerson[] {
  const byKey = new Map<string, ShowcasePerson>();
  for (const r of records) {
    for (const a of r.authors) {
      const k = personKey(a);
      const prev = byKey.get(k);
      if (!prev) byKey.set(k, { ...a });
      else if (!prev.image && a.image) prev.image = a.image;
    }
  }
  return [...byKey.values()].sort((a, b) =>
    a.displayName.localeCompare(b.displayName, "en", { sensitivity: "base" }),
  );
}

/** Records the showcase calls "documented": in the program, Qualified or better. */
export function documentedRecords(records: ShowcaseRecord[]): ShowcaseRecord[] {
  return records.filter((r) => r.inProgram && countsTowardDocumented(r.status));
}

/** Documented records per department, in the canonical department order, empty ones dropped. */
export function departmentsAtWork(
  records: ShowcaseRecord[],
): { department: Department; documented: number; confirmed: number }[] {
  return DEPARTMENTS.map((d) => {
    const mine = records.filter((r) => r.department === d);
    return {
      department: d,
      documented: mine.length,
      confirmed: mine.filter((r) => r.status === "confirmed_positive_roi").length,
    };
  }).filter((d) => d.documented > 0);
}

const numFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

const PERIOD_WORD: Record<BaselinePeriod, string> = {
  week: "a week",
  month: "a month",
  quarter: "a quarter",
  year: "a year",
};

/**
 * Before → after, in the record's own terms: "8 → 1 hours a month" for time
 * saved, "5.5 → 2 days per case (64% lower)" for an outcome. Null when the
 * measurement isn't there to say it.
 */
export function beforeAfterLine(
  uc: RoiRecordFields & { baselineUnit: string | null },
): string | null {
  if (uc.valueType === "time_saved") {
    if (uc.baselineValue == null || uc.postValue == null || !uc.baselinePeriod)
      return null;
    if (!(uc.baselinePeriod in PERIODS_PER_YEAR)) return null;
    const unit = uc.postValue === 1 && uc.baselineValue === 1 ? "hour" : "hours";
    return `${numFmt.format(uc.baselineValue)} → ${numFmt.format(uc.postValue)} ${unit} ${PERIOD_WORD[uc.baselinePeriod]}`;
  }
  if (uc.valueType === "outcome") {
    const c = actualChange(uc);
    return c ? fmtOutcomeChange(c, uc.baselineUnit) : null;
  }
  return null;
}

/**
 * Does this text carry a dollar figure? Dollars never appear on open
 * surfaces; the annual-ROI note is the one place allowed them, and it is
 * admin-only. Net-impact statements are free text, so they are checked.
 */
export function hasDollarFigure(text: string | null | undefined): boolean {
  if (!text) return false;
  return /\$\s?\d|US\$|\b\d[\d,.]*\s?(?:k|m)?\s?(?:USD|dollars?)\b|\bdollars?\b/i.test(
    text,
  );
}

/** The net-impact sentence if it is safe for everyone to read, else null. */
export function openNetImpact(text: string | null | undefined): string | null {
  const t = text?.trim();
  if (!t || hasDollarFigure(t)) return null;
  return t;
}
