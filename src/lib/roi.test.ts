import { describe, expect, it } from "vitest";
import {
  actualChange,
  actualRoi,
  baselineUnitFor,
  calculateRoi,
  expectedChange,
  expectedRoi,
  fmtHours,
  fmtMeasure,
  fmtOutcomeChange,
  fmtPayback,
  fmtPct,
  isRevisitDue,
  looksLikeElapsedTime,
  netImpactDraft,
  offersRoiButton,
  outcomeChange,
  outcomeChangePhrase,
  outcomeDirection,
  outcomeImpactDraft,
  pctRemoved,
  periodFor,
  unitAfterTypeChange,
  roiCoachAction,
  roiReadoutLine,
  roiStepFor,
  roiWorkedOut,
} from "./roi";

/**
 * The worked examples are the training module's own (roi-wksp, Kate Schaff's
 * ROI workshop). They are the contract: a lead who did the worksheet there
 * and types the same numbers here must see the same percentage.
 */
describe("calculateRoi — the workshop's worked examples", () => {
  const mpr = {
    valueType: "time_saved" as const,
    baselineValue: 10,
    baselinePeriod: "month" as const,
    buildHours: 80,
    maintenanceHoursPerYear: 20,
  };

  it("MPR metrics automation, expected: 35%, payback about 9 months, year two 440%", () => {
    const r = calculateRoi({ ...mpr, afterValue: 1 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.figures.hoursSavedPerYear).toBeCloseTo(108);
    expect(r.figures.yearOneNetHours).toBeCloseTo(28);
    expect(r.figures.yearOneRoiPct).toBeCloseTo(35);
    expect(fmtPayback(r.figures.paybackMonths)).toBe("about 9 months");
    expect(r.figures.yearTwoRoiPct).toBeCloseTo(440);
    expect(r.figures.twoYearRoiPct).toBeCloseTo(116);
    expect(roiReadoutLine(r.figures, "Expected")).toBe(
      "Expected ROI, year one: 35% · payback about 9 months · year two 440%",
    );
  });

  it("MPR, actual: 8 hours a month really saved is 20%", () => {
    const r = calculateRoi({ ...mpr, afterValue: 2, maintenanceHoursPerYear: null });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.figures.hoursSavedPerYear).toBeCloseTo(96);
    expect(r.figures.yearOneRoiPct).toBeCloseTo(20);
    expect(fmtPayback(r.figures.paybackMonths)).toBe("about 10 months");
    expect(r.figures.yearTwoRoiPct).toBeNull();
  });

  it("the training module itself: 10 hours of value for 1 hour of build is 900%", () => {
    // A one-off saving is a baseline per year with nothing left after.
    const r = calculateRoi({
      valueType: "time_saved",
      baselineValue: 10,
      baselinePeriod: "year",
      afterValue: 0,
      buildHours: 1,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.figures.yearOneRoiPct).toBeCloseTo(900);
    expect(fmtPayback(r.figures.paybackMonths)).toBe("about 1 month");
  });

  it("knowledge check #1: 4 hours a month against a 60-hour build is −20%, payback 15 months", () => {
    const r = calculateRoi({
      valueType: "time_saved",
      baselineValue: 4,
      baselinePeriod: "month",
      afterValue: 0,
      buildHours: 60,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.figures.yearOneRoiPct).toBeCloseTo(-20);
    expect(fmtPct(r.figures.yearOneRoiPct)).toBe("−20%");
    expect(fmtPayback(r.figures.paybackMonths)).toBe("about 15 months");
  });

  it("normalises a weekly baseline to a year", () => {
    const r = calculateRoi({
      valueType: "time_saved",
      baselineValue: 2,
      baselinePeriod: "week",
      afterValue: 0.5,
      buildHours: 39,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.figures.hoursSavedPerYear).toBeCloseTo(78);
    expect(r.figures.yearOneRoiPct).toBeCloseTo(100);
  });

  it("a workflow that made things slower is negative, and never pays back", () => {
    const r = calculateRoi({
      valueType: "time_saved",
      baselineValue: 10,
      baselinePeriod: "month",
      afterValue: 12,
      buildHours: 80,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.figures.yearOneRoiPct).toBeLessThan(-100);
    expect(r.figures.paybackMonths).toBeNull();
    expect(fmtPayback(r.figures.paybackMonths)).toBe("never");
  });
});

describe("calculateRoi — what it refuses to compute", () => {
  const base = {
    valueType: "time_saved" as const,
    baselineValue: 10,
    baselinePeriod: "month" as const,
    afterValue: 1,
    buildHours: 80,
  };

  it("needs a value type, and only time saved computes", () => {
    expect(calculateRoi({ ...base, valueType: null })).toEqual({
      ok: false,
      reason: "value_type",
    });
    expect(calculateRoi({ ...base, valueType: "revenue" })).toEqual({
      ok: false,
      reason: "revenue_case",
    });
  });

  it("never computes an hours ROI for an outcome, whatever numbers it holds", () => {
    // The IDM report: 5.5 days a case stays open, expected 2. Read as hours
    // per month this would be 42 hours saved a year — and a made-up ROI.
    expect(
      calculateRoi({ ...base, valueType: "outcome", baselineValue: 5.5, afterValue: 2 }),
    ).toEqual({ ok: false, reason: "outcome_case" });
  });

  it("names the first missing input, in the order the form asks", () => {
    expect(calculateRoi({ ...base, baselineValue: null })).toEqual({
      ok: false,
      reason: "baseline",
    });
    expect(calculateRoi({ ...base, baselinePeriod: null })).toEqual({
      ok: false,
      reason: "period",
    });
    expect(calculateRoi({ ...base, afterValue: undefined })).toEqual({
      ok: false,
      reason: "after",
    });
    expect(calculateRoi({ ...base, buildHours: null })).toEqual({
      ok: false,
      reason: "build_hours",
    });
  });

  it("treats zero build hours as missing — there is nothing to divide by", () => {
    expect(calculateRoi({ ...base, buildHours: 0 })).toEqual({
      ok: false,
      reason: "build_hours",
    });
  });
});

describe("expected and actual ROI from a record", () => {
  const record = {
    valueType: "time_saved" as const,
    baselineValue: 10,
    baselinePeriod: "month" as const,
    expectedValue: 1,
    postValue: 2,
    buildHours: 80,
    maintenanceHoursPerYear: 20,
  };

  it("reads expected from expectedValue and actual from postValue", () => {
    const e = expectedRoi(record);
    const a = actualRoi(record);
    expect(e.ok && Math.round(e.figures.yearOneRoiPct)).toBe(35);
    expect(a.ok && Math.round(a.figures.yearOneRoiPct)).toBe(20);
  });

  it("a record with no value type computes nothing — legacy records look as they always did", () => {
    expect(expectedRoi({ ...record, valueType: null }).ok).toBe(false);
    expect(actualRoi({ ...record, valueType: null }).ok).toBe(false);
  });

  it("a plan without a measurement has expected but not actual", () => {
    expect(expectedRoi({ ...record, postValue: null }).ok).toBe(true);
    expect(actualRoi({ ...record, postValue: null })).toEqual({
      ok: false,
      reason: "after",
    });
  });
});

describe("formatting", () => {
  it("rounds percentages and uses a real minus sign", () => {
    expect(fmtPct(35.4)).toBe("35%");
    expect(fmtPct(-19.6)).toBe("−20%");
    expect(fmtPct(0)).toBe("0%");
  });

  it("spells payback the way the module does", () => {
    expect(fmtPayback(0.4)).toBe("under a month");
    expect(fmtPayback(1.2)).toBe("about 1 month");
    expect(fmtPayback(8.89)).toBe("about 9 months");
    expect(fmtPayback(40)).toBe("over 3 years");
    expect(fmtPayback(null)).toBe("never");
  });

  it("pluralises hours and keeps one decimal", () => {
    expect(fmtHours(1)).toBe("1 hour");
    expect(fmtHours(0.5)).toBe("0.5 hours");
    expect(fmtHours(108)).toBe("108 hours");
    expect(fmtHours(1234.56)).toBe("1,234.6 hours");
  });

  it("gives the percentage of time removed, the way the worksheet phrases it", () => {
    expect(pctRemoved(10, 1)).toBeCloseTo(90);
    expect(pctRemoved(10, 12)).toBeCloseTo(-20);
    expect(pctRemoved(null, 1)).toBeNull();
    expect(pctRemoved(0, 0)).toBeNull();
  });

  it("fixes the unit for a value type and leaves it free otherwise", () => {
    expect(baselineUnitFor("time_saved")).toBe("hours");
    expect(baselineUnitFor("revenue")).toBe("%");
    expect(baselineUnitFor("outcome")).toBeNull();
    expect(baselineUnitFor(null)).toBeNull();
  });
});

describe("outcomes — a measure in its own unit", () => {
  it("reads which way is better from the expected value", () => {
    expect(outcomeDirection(5.5, 2)).toBe("lower");
    expect(outcomeDirection(40, 60)).toBe("higher");
    expect(outcomeDirection(5.5, 5.5)).toBeNull();
    expect(outcomeDirection(5.5, null)).toBeNull();
    expect(outcomeDirection(null, 2)).toBeNull();
  });

  it("measures the change against the baseline, and against the plan", () => {
    const c = outcomeChange(5.5, 2, 2)!;
    expect(c.delta).toBeCloseTo(-3.5);
    expect(c.pctChange).toBeCloseTo(-63.64, 1);
    expect(c.onPlan).toBe(true);
    // Measured worse than the baseline, when the plan said lower.
    expect(outcomeChange(5.5, 6, 2)!.onPlan).toBe(false);
    // Unchanged is not on plan.
    expect(outcomeChange(5.5, 5.5, 2)!.onPlan).toBe(false);
    // Higher is better for a rate.
    expect(outcomeChange(40, 55, 60)!.onPlan).toBe(true);
  });

  it("makes no judgement without a plan, and no percentage from a zero baseline", () => {
    expect(outcomeChange(5.5, 2)!.onPlan).toBeNull();
    expect(outcomeChange(0, 3)!.pctChange).toBeNull();
    expect(outcomeChange(null, 2)).toBeNull();
    expect(outcomeChange(5.5, null)).toBeNull();
  });

  it("reads expected and actual off an outcome record only", () => {
    const uc = {
      valueType: "outcome" as const,
      baselineValue: 5.5,
      baselinePeriod: null,
      expectedValue: 2,
      postValue: 3,
      buildHours: 40,
      maintenanceHoursPerYear: null,
    };
    expect(expectedChange(uc)!.after).toBe(2);
    expect(actualChange(uc)!.after).toBe(3);
    expect(actualChange(uc)!.onPlan).toBe(true);
    expect(expectedRoi(uc).ok).toBe(false);
    expect(actualChange({ ...uc, valueType: "time_saved" })).toBeNull();
    expect(expectedChange({ ...uc, valueType: null })).toBeNull();
  });

  it("spells the change in the measure's own unit", () => {
    const c = outcomeChange(5.5, 2, 2)!;
    expect(fmtMeasure(5.5, "days per case")).toBe("5.5 days per case");
    expect(fmtMeasure(40, "%")).toBe("40%");
    expect(fmtMeasure(3, null)).toBe("3");
    expect(outcomeChangePhrase(c, "days per case")).toBe("64% lower");
    expect(fmtOutcomeChange(c, "days per case")).toBe("5.5 → 2 days per case (64% lower)");
  });

  it("speaks a rate's change in points, not a percentage of a percentage", () => {
    const c = outcomeChange(40, 60, 60)!;
    expect(outcomeChangePhrase(c, "%")).toBe("20 points higher");
    expect(outcomeChangePhrase(outcomeChange(40, 41)!, "% same day")).toBe("1 point higher");
    expect(fmtOutcomeChange(c, "%")).toBe("40% → 60% (20 points higher)");
  });

  it("falls back to the raw difference from a zero baseline, and says no change", () => {
    expect(outcomeChangePhrase(outcomeChange(0, 3)!, "escalations a week")).toBe(
      "3 escalations a week higher",
    );
    expect(outcomeChangePhrase(outcomeChange(4, 4)!, "days")).toBe("no change");
  });

  it("drafts a net-impact sentence with no hours and no ROI", () => {
    const c = outcomeChange(5.5, 2, 2)!;
    const s = outcomeImpactDraft(c, "days per case", "average elapsed days an IDM case stays open");
    expect(s).toBe(
      "Average elapsed days an IDM case stays open: from 5.5 days per case to 2 days per case, 64% lower.",
    );
    expect(s).not.toMatch(/hour|ROI|\$/);
    expect(outcomeImpactDraft(outcomeChange(4, 4)!, "days", null)).toBe(
      "The measure: unchanged at 4 days.",
    );
  });
});

describe("switching value type", () => {
  it("gives a fixed type its own unit, whatever was there", () => {
    expect(unitAfterTypeChange("outcome", "time_saved", "days per case")).toBe("hours");
    expect(unitAfterTypeChange(null, "revenue", "deals")).toBe("%");
  });

  it("drops the old fixed unit on the way into Outcome, and keeps a written one", () => {
    expect(unitAfterTypeChange("time_saved", "outcome", "hours")).toBeNull();
    expect(unitAfterTypeChange("revenue", null, "%")).toBeNull();
    expect(unitAfterTypeChange(null, "outcome", "days per case")).toBe("days per case");
    expect(unitAfterTypeChange("time_saved", "outcome", " ")).toBeNull();
  });

  it("keeps a period only where the type has one", () => {
    expect(periodFor("time_saved", "month")).toBe("month");
    expect(periodFor(null, "month")).toBe("month");
    expect(periodFor("outcome", "month")).toBeNull();
    expect(periodFor("revenue", "year")).toBeNull();
    expect(periodFor("time_saved", undefined)).toBeNull();
  });
});

describe("looksLikeElapsedTime — the nudge toward Outcome", () => {
  it("notices end-to-end durations", () => {
    for (const m of [
      "Average elapsed days per IDM case",
      "How long an IDM case stays open",
      "Median redline turnaround",
      "Days to first full RFP draft",
      "Time to resolution",
      "Ticket cycle time",
      "First response time",
      "SLA breaches",
    ]) {
      expect(looksLikeElapsedTime(m), m).toBe(true);
    }
    expect(looksLikeElapsedTime("Per IDM case", "business days")).toBe(true);
  });

  it("stays quiet on hands-on hours and on a period", () => {
    for (const m of [
      "Hours BizOps spends pulling metrics for the monthly review",
      "Hours per week pulling metrics",
      "Hours a month of manual QA",
      "Hands-on hours per case, which take two days end to end",
      "Staff hours per onboarding",
      "Demo-to-close win rate",
      "",
    ]) {
      expect(looksLikeElapsedTime(m), m).toBe(false);
    }
    expect(looksLikeElapsedTime(null, null)).toBe(false);
  });
});

describe("netImpactDraft", () => {
  it("writes the MPR actual in hours, with payback beside ROI", () => {
    const r = calculateRoi({
      valueType: "time_saved",
      baselineValue: 10,
      baselinePeriod: "month",
      afterValue: 2,
      buildHours: 80,
      maintenanceHoursPerYear: 20,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(netImpactDraft(r.figures)).toBe(
      "Saves about 8 hours a month, 96 hours a year. The 80-hour build pays back in about 10 months. Year-one ROI 20%. Year two, after 20 hours of maintenance: 380%.",
    );
  });

  it("says so when the workflow costs time rather than saving it", () => {
    const r = calculateRoi({
      valueType: "time_saved",
      baselineValue: 10,
      baselinePeriod: "month",
      afterValue: 12,
      buildHours: 80,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(netImpactDraft(r.figures)).toMatch(/^Takes about 2 hours more a month/);
  });

  it("never mentions dollars", () => {
    const r = calculateRoi({
      valueType: "time_saved",
      baselineValue: 10,
      baselinePeriod: "month",
      afterValue: 1,
      buildHours: 80,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(netImpactDraft(r.figures)).not.toMatch(/\$/);
  });
});

describe("roiStepFor — which step opens first", () => {
  const today = "2026-10-21";

  it("opens the plan while the workflow is being scoped or built", () => {
    for (const status of ["in_discovery", "approved_by_fl", "under_construction"] as const) {
      expect(roiStepFor({ status, revisitOn: null, today })).toBe(1);
    }
  });

  it("opens expected ROI once it is in testing or launched", () => {
    expect(roiStepFor({ status: "in_testing", revisitOn: null, today })).toBe(2);
    expect(roiStepFor({ status: "launched", revisitOn: null, today })).toBe(2);
  });

  it("opens actual ROI once the revisit date has passed, whatever the status", () => {
    expect(roiStepFor({ status: "launched", revisitOn: "2026-10-01", today })).toBe(3);
    expect(roiStepFor({ status: "in_discovery", revisitOn: today, today })).toBe(3);
    expect(roiStepFor({ status: "launched", revisitOn: "2026-12-01", today })).toBe(2);
  });

  it("opens actual ROI wherever a measurement already exists", () => {
    expect(
      roiStepFor({ status: "launched", revisitOn: null, today, postValue: 2 }),
    ).toBe(3);
    expect(
      roiStepFor({ status: "in_testing", revisitOn: "2026-12-01", today, postValue: 0 }),
    ).toBe(3);
    expect(
      roiStepFor({ status: "launched", revisitOn: null, today, postValue: null }),
    ).toBe(2);
  });

  it("opens actual ROI for Kate's two stages", () => {
    expect(roiStepFor({ status: "qualified", revisitOn: null, today })).toBe(3);
    expect(roiStepFor({ status: "confirmed_positive_roi", revisitOn: null, today })).toBe(3);
  });
});

describe("roiCoachAction — which Coach door the record offers", () => {
  const incomplete = {
    status: "launched" as const,
    successCriterion: "90% pulled automatically",
    successCriterionMet: "not_yet" as const,
    baselineMetric: "Hours on the pull",
    baselineValue: 10,
    postValue: null,
    measurementMethod: "Calendar blocks",
    netImpactStatement: null,
    isPositive: null,
    roiStatus: "in_progress" as const,
  };
  const complete = {
    ...incomplete,
    successCriterionMet: "yes" as const,
    postValue: 2,
    netImpactStatement: "Saves about 8 hours a month.",
    isPositive: true,
    roiStatus: "complete" as const,
  };

  it("offers scoring on an incomplete record, at any stage", () => {
    expect(roiCoachAction(incomplete, true)).toBe("score");
    expect(roiCoachAction({ ...incomplete, status: "in_discovery" }, true)).toBe("score");
    expect(roiCoachAction({ ...incomplete, status: "qualified" }, true)).toBe("score");
  });

  it("offers the review packet once the checklist is complete", () => {
    expect(roiCoachAction(complete, true)).toBe("review");
    expect(roiCoachAction({ ...complete, status: "qualified" }, true)).toBe("review");
  });

  it("offers nothing to someone who cannot edit, or on a confirmed record", () => {
    expect(roiCoachAction(incomplete, false)).toBeNull();
    expect(roiCoachAction(complete, false)).toBeNull();
    expect(roiCoachAction({ ...complete, status: "confirmed_positive_roi" }, true)).toBeNull();
  });
});

describe("the Score the ROI band — live records with no number yet", () => {
  const timeSaved = {
    status: "launched" as const,
    valueType: "time_saved" as const,
    baselineValue: 10,
    baselinePeriod: "month" as const,
    expectedValue: 2,
    postValue: null,
    buildHours: 20,
    maintenanceHoursPerYear: null,
  };
  const me = { mine: true, editable: true };

  it("works the number out per kind of value", () => {
    expect(roiWorkedOut(timeSaved)).toBe(false);
    expect(roiWorkedOut({ ...timeSaved, postValue: 3 })).toBe(true);
    // An after-value with no build hours is still not a worked-out ROI.
    expect(roiWorkedOut({ ...timeSaved, postValue: 3, buildHours: null })).toBe(false);
    expect(roiWorkedOut({ ...timeSaved, valueType: "outcome", postValue: 4 })).toBe(true);
    expect(roiWorkedOut({ ...timeSaved, valueType: "outcome" })).toBe(false);
    expect(roiWorkedOut({ ...timeSaved, valueType: "revenue", postValue: 1 })).toBe(true);
    expect(roiWorkedOut({ ...timeSaved, valueType: null, postValue: 3 })).toBe(false);
  });

  it("shows on your own Launched or Qualified record until the ROI is worked out", () => {
    expect(offersRoiButton(timeSaved, me)).toBe(true);
    expect(offersRoiButton({ ...timeSaved, status: "qualified" }, me)).toBe(true);
    expect(offersRoiButton({ ...timeSaved, postValue: 3 }, me)).toBe(false);
  });

  it("stays off before launch, after confirmation, and on other people's records", () => {
    expect(offersRoiButton({ ...timeSaved, status: "in_testing" }, me)).toBe(false);
    expect(offersRoiButton({ ...timeSaved, status: "confirmed_positive_roi" }, me)).toBe(false);
    expect(offersRoiButton(timeSaved, { mine: false, editable: true })).toBe(false);
    expect(offersRoiButton(timeSaved, { mine: true, editable: false })).toBe(false);
  });
});

describe("isRevisitDue — Kate's step 6", () => {
  const today = "2026-10-21";
  const launched = { status: "launched" as const, revisitOn: "2026-10-01", postValue: null };

  it("is due once the date has passed with nothing measured", () => {
    expect(isRevisitDue(launched, today)).toBe(true);
    expect(isRevisitDue({ ...launched, revisitOn: today }, today)).toBe(true);
  });

  it("is not due before the date, without a date, or once measured", () => {
    expect(isRevisitDue({ ...launched, revisitOn: "2026-12-01" }, today)).toBe(false);
    expect(isRevisitDue({ ...launched, revisitOn: null }, today)).toBe(false);
    expect(isRevisitDue({ ...launched, postValue: 2 }, today)).toBe(false);
  });

  it("is never due on a confirmed record", () => {
    expect(isRevisitDue({ ...launched, status: "confirmed_positive_roi" }, today)).toBe(false);
  });

  it("is due at any other stage — a plan with a date is a plan", () => {
    expect(isRevisitDue({ ...launched, status: "in_discovery" }, today)).toBe(true);
    expect(isRevisitDue({ ...launched, status: "qualified" }, today)).toBe(true);
  });
});
