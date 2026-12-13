import "server-only";
import { eq, inArray, or } from "drizzle-orm";
import { getDb } from "@/db/client";
import { appSettings, users } from "@/db/schema";
import {
  FEATURED_SETTING_KEY,
  parseFeatured,
  type ShowcaseRecord,
} from "@/lib/showcase";
import { listUseCases, type UseCaseRow } from "./use-case-queries";

/** The admin's featured list, in their order. Empty until someone picks. */
export async function getFeaturedIds(): Promise<string[]> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(appSettings)
    .where(eq(appSettings.key, FEATURED_SETTING_KEY));
  return parseFeatured(row?.value);
}

/**
 * Every live record, shaped for the showcase, with each credited person's
 * Google photo when they have signed in. A person matches a user by user id
 * first, then through the directory row the user is linked to.
 *
 * Deliberately never reads the annual-ROI note: that lives in status_changes
 * and may carry dollars. The showcase is an open surface.
 */
export async function getShowcaseRecords(): Promise<ShowcaseRecord[]> {
  const rows = await listUseCases();

  const photoOf = await authorPhotos(rows.flatMap((r) => r.authors));

  return rows.map((r) => toShowcaseRecord(r, photoOf));
}

/** One record row, shaped for the showcase. Shared with the program snapshot. */
export function toShowcaseRecord(
  r: UseCaseRow,
  photoOf: (a: Credited) => string | null,
): ShowcaseRecord {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    status: r.status,
    department: r.department,
    teamName: r.teamName,
    inProgram: r.inProgram,
    roiConfirmedAt: r.roiConfirmedAt,
    valueType: r.valueType,
    baselineValue: r.baselineValue,
    baselinePeriod: r.baselinePeriod,
    expectedValue: r.expectedValue,
    postValue: r.postValue,
    buildHours: r.buildHours,
    maintenanceHoursPerYear: r.maintenanceHoursPerYear,
    baselineUnit: r.baselineUnit,
    baselineMetric: r.baselineMetric,
    netImpactStatement: r.netImpactStatement,
    authors: r.authors.map((a) => ({
      displayName: a.displayName,
      personId: a.personId,
      userId: a.userId,
      image: photoOf(a),
    })),
  };
}

type Credited = { userId: string | null; personId: string | null };

/**
 * Google photos for a set of credited people: by user id first, then
 * through the directory row a user is linked to. One query however many
 * people. Returns a lookup that answers null for anyone without a photo.
 */
export async function authorPhotos(
  authors: Credited[],
): Promise<(a: Credited) => string | null> {
  const userIds = new Set<string>();
  const personIds = new Set<string>();
  for (const a of authors) {
    if (a.userId) userIds.add(a.userId);
    if (a.personId) personIds.add(a.personId);
  }
  const photoByUser = new Map<string, string>();
  const photoByPerson = new Map<string, string>();
  const conds = [
    userIds.size ? inArray(users.id, [...userIds]) : null,
    personIds.size ? inArray(users.personId, [...personIds]) : null,
  ].filter((c) => c !== null);
  if (conds.length) {
    const found = await getDb()
      .select({ id: users.id, personId: users.personId, image: users.image })
      .from(users)
      .where(conds.length === 1 ? conds[0] : or(...conds));
    for (const u of found) {
      if (!u.image) continue;
      photoByUser.set(u.id, u.image);
      if (u.personId) photoByPerson.set(u.personId, u.image);
    }
  }
  return (a) =>
    (a.userId ? photoByUser.get(a.userId) : undefined) ??
    (a.personId ? photoByPerson.get(a.personId) : undefined) ??
    null;
}
