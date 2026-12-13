import { describe, expect, it } from "vitest";
import {
  buildSnapshot,
  fmtAsOf,
  largePhoto,
  snapshotMarkdown,
  snapshotRow,
  type SnapshotLead,
  type SnapshotRecord,
} from "./snapshot";

function rec(over: Partial<SnapshotRecord> = {}): SnapshotRecord {
  return {
    id: "r1",
    title: "A workflow",
    description: "Does a thing.",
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
    baselineMetric: "Hours a month on the task",
    netImpactStatement: "Seven hours a month back.",
    authors: [],
    successCriterion: "The task takes an hour",
    successCriterionMet: "yes",
    measurementMethod: "Timed a month before and after",
    isPositive: true,
    roiStatus: "complete",
    ...over,
  };
}

function lead(over: Partial<SnapshotLead> = {}): SnapshotLead {
  return {
    name: "Pat Lead",
    department: "css",
    state: "assigned",
    teams: [],
    image: null,
    ...over,
  };
}

const ASOF = new Date("2026-12-13T20:05:00Z");

/** One of everything the snapshot sorts records into. 84 hours a year each when time saved. */
const RECORDS = [
  rec({ id: "a", title: "Confirmed win" }),
  rec({ id: "b", title: "Ready one", status: "qualified" }),
  rec({ id: "c", title: "Criterion pending", status: "qualified", successCriterionMet: "not_yet" }),
  rec({ id: "d", title: "Launched and scored", status: "launched" }),
  rec({ id: "e", title: "Measured early", status: "in_testing" }),
  rec({ id: "f", title: "Being built", status: "under_construction", postValue: null }),
  rec({ id: "g", title: "Community win", inProgram: false }),
];

describe("buildSnapshot", () => {
  const s = buildSnapshot({ records: RECORDS, featuredIds: [], leads: [], asOf: ASOF });

  it("counts the program only: the 45 is Qualified or better, the 15 is Confirmed", () => {
    expect(s.documented).toBe(3);
    expect(s.confirmed).toBe(1);
    expect(s.programTotal).toBe(6);
    expect(s.communityTotal).toBe(1);
  });

  it("adds hours from confirmed program records only, like the home page", () => {
    expect(s.hours).toBe(84);
    expect(s.hoursCounted).toBe(1);
  });

  it("sorts what is waiting on Kate by the record page's own rules", () => {
    expect(s.readyToConfirm.map((r) => r.id)).toEqual(["b"]);
    expect(s.numbersIn.map((r) => r.id)).toEqual(["c", "d"]);
    expect(s.measuredEarly.map((r) => r.id)).toEqual(["e"]);
    expect(s.numbersIn[0].gaps).toContain("Success criterion not yet evaluated");
  });

  it("says what confirming the ready records would make it, adding only those", () => {
    expect(s.ifReadyConfirmed).toEqual({ confirmed: 2, hours: 168 });
  });

  it("counts each stage and everything that reached it", () => {
    expect(s.byStatus.qualified).toBe(2);
    expect(s.reached.qualified).toBe(3);
    expect(s.reached.launched).toBe(4);
    expect(s.reached.in_discovery).toBe(6);
  });

  it("lists what is still on the way, furthest along first", () => {
    expect(s.beforeQualified.map((r) => r.id)).toEqual(["d", "e", "f"]);
    expect(s.qualifiedNotConfirmed.map((r) => r.id)).toEqual(["c", "b"]);
    expect(s.community.map((r) => r.id)).toEqual(["g"]);
  });

  it("runs confirmed wins newest first", () => {
    const wins = buildSnapshot({
      records: [
        rec({ id: "old", roiConfirmedAt: new Date("2026-10-01") }),
        rec({ id: "new", roiConfirmedAt: new Date("2026-12-01") }),
      ],
      featuredIds: [],
      leads: [],
      asOf: ASOF,
    });
    expect(wins.confirmedWins.map((r) => r.id)).toEqual(["new", "old"]);
  });

  it("keeps the admin's featured order and lists leads alphabetically", () => {
    const t = buildSnapshot({
      records: RECORDS,
      featuredIds: ["d", "gone", "a"],
      leads: [lead({ name: "Zoe" }), lead({ name: "amir" })],
      asOf: ASOF,
    });
    expect(t.featured.map((r) => r.id)).toEqual(["d", "a"]);
    expect(t.leads.map((l) => l.name)).toEqual(["amir", "Zoe"]);
  });
});

describe("snapshotRow", () => {
  it("leaves out a net-impact sentence that carries a dollar figure", () => {
    const r = snapshotRow(rec({ netImpactStatement: "Saves $1.20/day" }));
    expect(r.netImpact).toBeNull();
    expect(r.netImpactWithheld).toBe(true);
  });

  it("gives a time-saved record its hours, ROI and payback", () => {
    const r = snapshotRow(rec());
    expect(r.hoursPerYear).toBe(84);
    expect(r.beforeAfter).toBe("8 → 1 hours a month");
    expect(r.yearOneRoi).toMatch(/%$/);
    expect(r.payback).toBe("under a month");
  });

  it("gives an outcome record no hours, only its change", () => {
    const r = snapshotRow(
      rec({ valueType: "outcome", baselineValue: 5, postValue: 2, baselineUnit: "days per case" }),
    );
    expect(r.hoursPerYear).toBeNull();
    expect(r.yearOneRoi).toBeNull();
    expect(r.beforeAfter).toContain("days per case");
  });
});

describe("largePhoto", () => {
  it("asks Google for a bigger copy", () => {
    expect(largePhoto("https://lh3.googleusercontent.com/a/abc=s96-c")).toBe(
      "https://lh3.googleusercontent.com/a/abc=s800-c",
    );
    expect(largePhoto("https://lh3.googleusercontent.com/a/abc")).toBe(
      "https://lh3.googleusercontent.com/a/abc=s800-c",
    );
  });

  it("leaves any other address alone", () => {
    expect(largePhoto("https://example.com/me.png")).toBe("https://example.com/me.png");
    expect(largePhoto(null)).toBeNull();
  });
});

describe("fmtAsOf", () => {
  it("says the time in Eastern, with the zone named", () => {
    const out = fmtAsOf(ASOF);
    expect(out).toContain("Sunday, December 13, 2026");
    expect(out).toContain("3:05");
    expect(out).toContain("EST");
  });
});

describe("snapshotMarkdown", () => {
  const md = snapshotMarkdown(
    buildSnapshot({
      records: [
        ...RECORDS,
        rec({ id: "h", title: "Bot", netImpactStatement: "About $36 a month" }),
      ],
      featuredIds: ["a"],
      leads: [lead({ name: "Ana", state: "pending" })],
      asOf: ASOF,
    }),
    "https://casespace.example",
  );

  it("says when it was taken, and to take a fresh one", () => {
    expect(md).toContain("Taken Sunday, December 13, 2026");
    expect(md).toContain("https://casespace.example/snapshot");
    expect(md).toContain("Take a fresh snapshot before using any number");
  });

  it("leads with the two goals", () => {
    expect(md).toContain("4 of 45");
    expect(md).toContain("2 of 15");
  });

  it("links every record so a reader can cite it", () => {
    expect(md).toContain("https://casespace.example/use-cases/b");
  });

  it("never carries a dollar figure", () => {
    expect(md).not.toMatch(/\$\s?\d/);
    expect(md).toContain("left out here because it mentions money");
  });

  it("names a lead's roster state when it isn't assigned", () => {
    expect(md).toContain("Ana (pending on the roster)");
  });
});
