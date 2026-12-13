import "server-only";
import type { SnapshotLead, SnapshotRecord } from "@/lib/snapshot";
import { listRoster } from "./reference";
import {
  authorPhotos,
  getFeaturedIds,
  toShowcaseRecord,
} from "./showcase-queries";
import { listUseCases } from "./use-case-queries";

/**
 * Everything the program snapshot is built from: every live record with its
 * ROI checklist fields, the admin's featured list, and the AI Leads roster,
 * with Google photos for credited people and leads alike.
 *
 * Like the showcase, it never reads the annual-ROI note: that lives in
 * status_changes and may carry dollars, and the snapshot is an open surface.
 */
export async function getSnapshotInputs(): Promise<{
  records: SnapshotRecord[];
  featuredIds: string[];
  leads: SnapshotLead[];
}> {
  const [rows, featuredIds, roster] = await Promise.all([
    listUseCases(),
    getFeaturedIds(),
    listRoster(),
  ]);
  const photoOf = await authorPhotos([
    ...rows.flatMap((r) => r.authors),
    ...roster,
  ]);
  return {
    records: rows.map((r) => ({
      ...toShowcaseRecord(r, photoOf),
      successCriterion: r.successCriterion,
      successCriterionMet: r.successCriterionMet,
      measurementMethod: r.measurementMethod,
      isPositive: r.isPositive,
      roiStatus: r.roiStatus,
    })),
    featuredIds,
    leads: roster.map((l) => ({
      name: l.name,
      department: l.department,
      state: l.state,
      teams: l.teams.map((t) => t.name),
      image: photoOf(l),
    })),
  };
}
