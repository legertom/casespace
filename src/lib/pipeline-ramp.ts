import type { UcStatus } from "./domain";
import { PALETTE } from "./palette";

/**
 * Sequential one-hue ramp for the ordered pipeline (pale blue → Clever navy).
 * Shared by the dashboard's pipeline and the drawings on /graphs, so the
 * same status is the same colour wherever it appears.
 */
export const PIPELINE_RAMP: Record<UcStatus, string> = {
  in_discovery: "#dce7fb",
  approved_by_fl: "#b5ccf6",
  under_construction: "#8aaef2",
  in_testing: "#5c8df0",
  launched: "#2f6cf0",
  qualified: "#0e46b8",
  confirmed_positive_roi: PALETTE.ink,
};

/** Ink that stays legible on a given step of the ramp. */
export function onRamp(index: number): string {
  return index >= 4 ? PALETTE.paper : PALETTE.ink;
}
