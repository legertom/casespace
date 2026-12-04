import { describe, expect, it } from "vitest";
import { STATUSES } from "./domain";
import { isReadyToConfirm } from "./ready-to-confirm";
import {
  actualRoiChanged,
  actualRoiLine,
  isScored,
  roiBell,
  type ScoredFields,
} from "./roi-scored";

/** Launched, measured, and nowhere near a complete checklist. */
const scored: ScoredFields = {
  status: "launched",
  inProgram: true,
  successCriterion: null,
  successCriterionMet: "not_yet",
  baselineMetric: "Hours BizOps spends pulling MPR metrics",
  baselineValue: 10,
  baselineUnit: "hours",
  baselinePeriod: "month",
  postValue: 2,
  measurementMethod: null,
  netImpactStatement: null,
  isPositive: null,
  roiStatus: "in_progress",
  valueType: "time_saved",
  buildHours: 80,
  maintenanceHoursPerYear: null,
};

const unscored: ScoredFields = { ...scored, postValue: null };

/** Qualified with all ten checklist items done. */
const ready: ScoredFields = {
  ...scored,
  status: "qualified",
  successCriterion: "MPR prep under two hours a month",
  successCriterionMet: "yes",
  measurementMethod: "Calendar time, same three people, both times",
  netImpactStatement: "Saves about 8 hours a month.",
  isPositive: true,
  roiStatus: "complete",
};

const admins = ["kate", "tom"];
const bell = (before: ScoredFields, after: ScoredFields, actorId = "lead") =>
  roiBell({ before, after, actorId, adminUserIds: admins });

describe("scored", () => {
  it("is a program record with an actual number, whatever the checklist says", () => {
    expect(isScored(scored)).toBe(true);
    expect(isReadyToConfirm(scored)).toBe(false);
  });

  it("is Launched or Qualified — the two places a score waits on a decision", () => {
    for (const status of STATUSES) {
      expect(isScored({ ...scored, status })).toBe(
        status === "launched" || status === "qualified",
      );
    }
  });

  it("needs the actual after-value, not just a plan", () => {
    expect(isScored(unscored)).toBe(false);
  });

  it("is never a community record", () => {
    expect(isScored({ ...scored, inProgram: false })).toBe(false);
  });

  it("covers every ready record, so ready can always outrank it", () => {
    expect(isReadyToConfirm(ready)).toBe(true);
    expect(isScored(ready)).toBe(true);
  });
});

describe("what counts as the numbers changing", () => {
  it.each([
    ["the actual", { postValue: 3 }],
    ["the baseline", { baselineValue: 12 }],
    ["the period", { baselinePeriod: "week" as const }],
    ["the unit", { baselineUnit: "tickets" }],
    ["the build hours", { buildHours: 40 }],
    ["maintenance", { maintenanceHoursPerYear: 20 }],
    ["the kind of value", { valueType: "revenue" as const }],
  ])("changes with %s", (_label, patch) => {
    expect(actualRoiChanged(scored, { ...scored, ...patch })).toBe(true);
  });

  it.each([
    ["the net-impact sentence", { netImpactStatement: "Fixed a typo." }],
    ["the method", { measurementMethod: "Same report both times" }],
    ["the success criterion", { successCriterion: "Under two hours" }],
    ["a checklist tick", { roiStatus: "complete" as const }],
    ["the outcome verdict", { isPositive: true }],
  ])("does not change with %s", (_label, patch) => {
    expect(actualRoiChanged(scored, { ...scored, ...patch })).toBe(false);
  });
});

describe("what a write does to the ROI bells", () => {
  it("rings scored when the actual number goes in at Launched", () => {
    // The Jen Kampf case, 2026-11-30: scored at Launched, never Qualified,
    // and nothing told Kate.
    expect(bell(unscored, scored)).toEqual({
      kind: "ring",
      notification: "roi_scored",
      recipients: ["kate", "tom"],
    });
  });

  it("rings scored on a Qualified record with ticks still missing", () => {
    const before = { ...unscored, status: "qualified" as const };
    const after = { ...scored, status: "qualified" as const };
    expect(bell(before, after)).toMatchObject({
      kind: "ring",
      notification: "roi_scored",
    });
  });

  it("rings again when the numbers change", () => {
    expect(bell(scored, { ...scored, postValue: 1 })).toMatchObject({
      kind: "ring",
      notification: "roi_scored",
    });
    expect(bell(scored, { ...scored, buildHours: 60 })).toMatchObject({
      kind: "ring",
      notification: "roi_scored",
    });
  });

  it("stays quiet for a save that leaves the numbers alone", () => {
    expect(
      bell(scored, { ...scored, netImpactStatement: "Saves 8 hours a month." }),
    ).toBeNull();
  });

  it("never tells whoever made the change, admin or not", () => {
    expect(bell(unscored, scored, "kate")).toEqual({
      kind: "ring",
      notification: "roi_scored",
      recipients: ["tom"],
    });
  });

  it("rings ready, not scored, when one write does both", () => {
    // The last number and the last tick in one save: one bell, the more
    // specific one.
    const before = { ...ready, postValue: null };
    expect(bell(before, ready)).toEqual({
      kind: "ring",
      notification: "ready_to_confirm",
      recipients: ["kate", "tom"],
    });
  });

  it("rings scored when a ready record's numbers are revised", () => {
    // Still ready before and after, so the ready bell alone says nothing —
    // which is how a re-scored record sat unannounced.
    expect(bell(ready, { ...ready, postValue: 0.5 })).toEqual({
      kind: "ring",
      notification: "roi_scored",
      recipients: ["kate", "tom"],
    });
  });

  it("rings scored when a record that already has a number is launched", () => {
    const before = { ...scored, status: "in_testing" as const };
    expect(bell(before, scored)).toMatchObject({
      kind: "ring",
      notification: "roi_scored",
    });
  });

  it("rings scored when an admin brings a scored record into the program", () => {
    expect(bell({ ...scored, inProgram: false }, scored, "kate")).toEqual({
      kind: "ring",
      notification: "roi_scored",
      recipients: ["tom"],
    });
  });

  it("does not ring when a scored record only moves Launched → Qualified", () => {
    expect(bell(scored, { ...scored, status: "qualified" }, "kate")).toBeNull();
  });

  it.each([
    ["confirmed", { status: "confirmed_positive_roi" as const }],
    ["sent back to testing", { status: "in_testing" as const }],
    ["the number is removed", { postValue: null }],
    ["taken out of the program", { inProgram: false }],
  ])("settles both kinds when %s", (_label, patch) => {
    expect(bell(ready, { ...ready, ...patch }, "kate")).toEqual({
      kind: "settle",
      notifications: ["ready_to_confirm", "roi_scored"],
    });
    expect(bell(scored, { ...scored, ...patch }, "kate")).toEqual({
      kind: "settle",
      notifications: ["ready_to_confirm", "roi_scored"],
    });
  });

  it("settles only the ready rows when a tick is reopened", () => {
    // Not ready any more, still scored: the request for a decision is
    // withdrawn, the number is still there.
    expect(bell(ready, { ...ready, roiStatus: "in_progress" })).toEqual({
      kind: "settle",
      notifications: ["ready_to_confirm"],
    });
  });

  it("settles the ready rows when a ready record is rejected to Launched", () => {
    expect(bell(ready, { ...ready, status: "launched" }, "kate")).toEqual({
      kind: "settle",
      notifications: ["ready_to_confirm"],
    });
  });

  it("says nothing about a record with no number and no readiness", () => {
    expect(bell(unscored, { ...unscored, buildHours: 40 })).toBeNull();
    expect(
      bell({ ...scored, inProgram: false }, {
        ...scored,
        inProgram: false,
        postValue: 1,
      }),
    ).toBeNull();
  });
});

describe("the measurement as a line in the Activity trail", () => {
  it("is nothing without an actual number", () => {
    expect(actualRoiLine(unscored)).toBeNull();
  });

  it("reads like the readout for a time-saved case", () => {
    // The training's MPR actual: 96 hours a year against an 80-hour build.
    expect(actualRoiLine(scored)).toBe(
      "20% in year one · payback about 10 months · 96 hours saved a year",
    );
  });

  it("falls back to before and after when no percentage computes", () => {
    expect(actualRoiLine({ ...scored, buildHours: null })).toBe(
      "10 to 2 hours per month",
    );
    expect(
      actualRoiLine({
        ...scored,
        valueType: "revenue",
        baselineValue: 50,
        postValue: 55,
        baselineUnit: "%",
        baselinePeriod: null,
      }),
    ).toBe("50 to 55 %");
    expect(
      actualRoiLine({
        ...scored,
        valueType: null,
        baselineValue: null,
        baselineUnit: " tickets ",
        baselinePeriod: null,
        postValue: 0.016666,
      }),
    ).toBe("0.02 tickets, no baseline");
  });

  it("reads an outcome as its change in its own unit — never as hours saved", () => {
    const idm = {
      ...scored,
      valueType: "outcome" as const,
      baselineMetric: "Average elapsed days an IDM case stays open",
      baselineValue: 5.5,
      postValue: 2,
      baselineUnit: "days per case",
      baselinePeriod: null,
    };
    expect(actualRoiLine(idm)).toBe("5.5 → 2 days per case (64% lower)");
    expect(actualRoiLine(idm)).not.toMatch(/hour|year one|payback/);
    // No baseline yet: the plain fallback, still in its own unit.
    expect(actualRoiLine({ ...idm, baselineValue: null })).toBe(
      "2 days per case, no baseline",
    );
  });

  it("carries no dollar figure", () => {
    expect(actualRoiLine(scored)).not.toMatch(/\$/);
  });

  it("differs exactly when a number that feeds it differs", () => {
    expect(actualRoiLine({ ...scored, postValue: 1 })).not.toBe(
      actualRoiLine(scored),
    );
    expect(
      actualRoiLine({ ...scored, netImpactStatement: "A different sentence." }),
    ).toBe(actualRoiLine(scored));
  });
});
