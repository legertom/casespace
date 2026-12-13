import { describe, expect, it } from "vitest";
import {
  MAX_FEATURED,
  beforeAfterLine,
  departmentsAtWork,
  documentedRecords,
  fmtRoundHours,
  hasDollarFigure,
  hoursGivenBack,
  hoursSavedPerYear,
  openNetImpact,
  orderFeatured,
  parseFeatured,
  peopleBehind,
  roundHours,
  toggleFeatured,
  type ShowcaseRecord,
} from "./showcase";

function rec(over: Partial<ShowcaseRecord> = {}): ShowcaseRecord {
  return {
    id: "r1",
    title: "A workflow",
    description: "",
    status: "confirmed_positive_roi",
    department: "css",
    teamName: null,
    inProgram: true,
    roiConfirmedAt: null,
    valueType: "time_saved",
    baselineValue: 8,
    baselinePeriod: "month",
    expectedValue: 1,
    postValue: 1,
    buildHours: 5,
    maintenanceHoursPerYear: null,
    baselineUnit: "hours",
    baselineMetric: null,
    netImpactStatement: null,
    authors: [],
    ...over,
  };
}

describe("hoursSavedPerYear", () => {
  it("reads the measured after-value, per year", () => {
    expect(hoursSavedPerYear(rec())).toBe(84);
  });
  it("is null for outcome and revenue cases", () => {
    expect(hoursSavedPerYear(rec({ valueType: "outcome" }))).toBeNull();
    expect(hoursSavedPerYear(rec({ valueType: "revenue" }))).toBeNull();
  });
  it("is null without a measurement, and for a workflow that costs time", () => {
    expect(hoursSavedPerYear(rec({ postValue: null }))).toBeNull();
    expect(hoursSavedPerYear(rec({ postValue: 9 }))).toBeNull();
  });
});

describe("hoursGivenBack", () => {
  it("adds confirmed, in-program, time-saved records only", () => {
    const total = hoursGivenBack([
      rec({ id: "a" }), // 84
      rec({ id: "b", baselineValue: 4, postValue: 2, baselinePeriod: "week" }), // 104
      rec({ id: "c", status: "qualified" }),
      rec({ id: "d", inProgram: false }),
      rec({ id: "e", valueType: "outcome" }),
    ]);
    expect(total).toEqual({ hours: 188, counted: 2 });
  });
});

describe("roundHours", () => {
  it("rounds to a precision a headline can honestly claim", () => {
    expect(roundHours(84)).toBe(85);
    expect(roundHours(188)).toBe(190);
    expect(roundHours(3514)).toBe(3500);
    expect(fmtRoundHours(3551)).toBe("3,600");
  });
});

describe("featured", () => {
  const records = ["a", "b", "c"].map((id) => rec({ id }));
  it("keeps the admin's order and drops ids that no longer resolve", () => {
    expect(orderFeatured(["c", "x", "a", "c"], records).map((r) => r.id)).toEqual([
      "c",
      "a",
    ]);
  });
  it("toggles without reordering, and caps the list", () => {
    expect(toggleFeatured(["a", "b"], "c", true)).toEqual(["a", "b", "c"]);
    expect(toggleFeatured(["a", "b", "c"], "b", false)).toEqual(["a", "c"]);
    expect(toggleFeatured(["a", "b"], "a", true)).toEqual(["b", "a"]);
    const many = Array.from({ length: MAX_FEATURED }, (_, i) => `id${i}`);
    expect(toggleFeatured(many, "new", true)).toHaveLength(MAX_FEATURED);
  });
  it("parses a hand-edited setting defensively", () => {
    expect(parseFeatured(["a", 3, null, "b"])).toEqual(["a", "b"]);
    expect(parseFeatured({ a: 1 })).toEqual([]);
    expect(parseFeatured(undefined)).toEqual([]);
  });
});

describe("peopleBehind", () => {
  it("lists each person once, alphabetically, keeping any photo found", () => {
    const people = peopleBehind([
      rec({
        authors: [
          { displayName: "Wendy Yu", personId: "p2", userId: null, image: null },
          { displayName: "arraine Siefert", personId: "p1", userId: null, image: null },
        ],
      }),
      rec({
        authors: [
          { displayName: "Wendy Yu", personId: "p2", userId: "u2", image: "https://x/w.jpg" },
          { displayName: "Justine Edrozo", personId: null, userId: null, image: null },
        ],
      }),
    ]);
    expect(people.map((p) => p.displayName)).toEqual([
      "arraine Siefert",
      "Justine Edrozo",
      "Wendy Yu",
    ]);
    expect(people[2].image).toBe("https://x/w.jpg");
  });
});

describe("documented and departments", () => {
  it("counts Qualified-or-better program records per department, in canonical order", () => {
    const docs = documentedRecords([
      rec({ id: "1", department: "people" }),
      rec({ id: "2", department: "css", status: "qualified" }),
      rec({ id: "3", department: "css" }),
      rec({ id: "4", department: "css", status: "in_testing" }),
      rec({ id: "5", department: "css", inProgram: false }),
    ]);
    expect(docs.map((r) => r.id)).toEqual(["1", "2", "3"]);
    const depts = departmentsAtWork(docs);
    expect(depts.find((d) => d.department === "css")).toEqual({
      department: "css",
      documented: 2,
      confirmed: 1,
    });
    expect(depts.every((d) => d.documented > 0)).toBe(true);
  });
});

describe("beforeAfterLine", () => {
  it("says time saved in hours per period", () => {
    expect(beforeAfterLine(rec())).toBe("8 → 1 hours a month");
  });
  it("says an outcome in its own unit", () => {
    expect(
      beforeAfterLine(
        rec({
          valueType: "outcome",
          baselineValue: 5.5,
          postValue: 2,
          expectedValue: 2,
          baselineUnit: "days per case",
        }),
      ),
    ).toBe("5.5 → 2 days per case (64% lower)");
  });
  it("is null without a measurement", () => {
    expect(beforeAfterLine(rec({ postValue: null }))).toBeNull();
    expect(beforeAfterLine(rec({ valueType: null }))).toBeNull();
  });
});

describe("hasDollarFigure", () => {
  it("catches dollar amounts however they are written", () => {
    for (const t of [
      "Recurring cost: about $1.20/day (~$36/month)",
      "Saves $ 400 a year",
      "worth 3k USD",
      "a few hundred dollars",
      "US$90",
    ]) {
      expect(hasDollarFigure(t), t).toBe(true);
    }
  });
  it("leaves hours, percentages and ordinary prose alone", () => {
    for (const t of [
      "Saves about 125 hours a month, 1,500 hours a year.",
      "Year-one ROI 955%.",
      "Cuts QA time from 4 hours to 2.",
      null,
    ]) {
      expect(hasDollarFigure(t), String(t)).toBe(false);
    }
  });
  it("openNetImpact hands back only safe, non-empty text", () => {
    expect(openNetImpact("  Saves 7 hours a month. ")).toBe("Saves 7 hours a month.");
    expect(openNetImpact("Costs $36/month")).toBeNull();
    expect(openNetImpact("   ")).toBeNull();
  });
});
