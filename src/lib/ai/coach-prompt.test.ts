import { describe, expect, it } from "vitest";
import { coachInstructions } from "./coach-prompt";
import { COACH_INTENTS } from "@/lib/domain";

const ctx = {
  userName: "Dana Whitfield",
  role: "employee",
  todayEt: "2026-08-10",
};

const WIZARD_MARKER = "## Intake wizard mode";
const ROI_MARKER = "## ROI review mode";
const DISCOVERY_MARKER = "## Discovery mode";
const COURSES_MARKER = "## Suggesting a course";

describe("the shared core", () => {
  it("is in every mode", () => {
    for (const intent of COACH_INTENTS) {
      const p = coachInstructions({ ...ctx, intent });
      expect(p).toContain("You are the Casespace Coach");
      expect(p).toContain("## Voice");
      expect(p).toContain("## What the program measures");
      expect(p).toContain("## Tools");
      expect(p).toContain("## Product feedback mode");
      expect(p).toContain("## Program housekeeping");
      // The counting rule is the one the Coach most easily gets wrong, so it
      // has to survive every way the prompt can be composed.
      expect(p).toContain("Never dollars");
    }
  });

  it("names the person and the day in every mode", () => {
    for (const intent of COACH_INTENTS) {
      const p = coachInstructions({ ...ctx, intent });
      expect(p).toContain("Dana Whitfield");
      expect(p).toContain("2026-08-10");
    }
  });
});

describe("live meeting breakouts", () => {
  it("offers the breakout procedure only to admins", () => {
    const admin = { ...ctx, role: "admin" };
    expect(coachInstructions({ ...admin, intent: "qa" })).toContain(
      "open_live_groups",
    );
    expect(coachInstructions({ ...ctx, intent: "qa" })).not.toContain(
      "open_live_groups",
    );
    expect(coachInstructions({ ...admin, intent: "discovery" })).toContain(
      "open_live_groups",
    );
    expect(coachInstructions({ ...admin, intent: "qa" })).toContain(
      'kind "live_groups_choice"',
    );
  });
});

describe("wizard, ROI review, and QA", () => {
  // These three carry all of the original mode sections, and on those they are
  // still identical — the intent changes which *kickoff* is sent, not what the
  // Coach is told it can do.
  //
  // The wizard now carries one section the other two do not, and that is the
  // whole of the difference between them. It is asserted as a difference of
  // exactly one section rather than by loosening the equality, because the
  // invariant worth keeping is "these modes do not quietly diverge", not
  // "these modes are byte-identical".
  it("agree on everything except the wizard's course section", () => {
    const wizard = coachInstructions({ ...ctx, intent: "wizard" });
    const qa = coachInstructions({ ...ctx, intent: "qa" });
    expect(coachInstructions({ ...ctx, intent: "roi_review" })).toBe(qa);
    expect(coachInstructions(ctx)).toBe(qa);

    const dropped = wizard.replace(
      /## Suggesting a course[\s\S]*?(?=## Product feedback mode)/,
      "",
    );
    expect(dropped).toBe(qa);
  });

  it("keep the wizard interview and the ROI packet", () => {
    const p = coachInstructions({ ...ctx, intent: "wizard" });
    expect(p).toContain(WIZARD_MARKER);
    expect(p).toContain(ROI_MARKER);
    expect(p).toContain("Kate-ready packet");
    expect(p).not.toContain(DISCOVERY_MARKER);
  });
});

describe("discovery mode", () => {
  const p = coachInstructions({ ...ctx, intent: "discovery" });

  it("replaces the wizard's fixed interview rather than adding to it", () => {
    expect(p).toContain(DISCOVERY_MARKER);
    expect(p).toContain("You are not running the intake wizard");
    // The failure this guards: a Discovery conversation that still has the
    // twelve-step interview in its context will drift into running it.
    expect(p).not.toContain(WIZARD_MARKER);
    expect(p).not.toContain(ROI_MARKER);
  });

  it("says what the job is, and what it is not", () => {
    expect(p).toContain(
      "Improve their understanding of the problem until the next best learning action becomes clear",
    );
    expect(p).toContain("Do not steer toward building software");
  });

  it("carries the four coaching moves and the one-question rule", () => {
    expect(p).toContain("**Ask**");
    expect(p).toContain("**Teach**");
    expect(p).toContain("**Suggest**");
    expect(p).toContain("**Challenge**");
    expect(p).toContain("One main question per reply");
  });

  it("permits non-AI outcomes and refuses to default either way", () => {
    expect(p).toContain("Do not default to building, and do not default to research");
    expect(p).toContain("decide AI doesn't help here");
  });

  it("keeps the checkpoint a proposal and the use case optional", () => {
    expect(p).toContain("propose_discovery_checkpoint");
    expect(p).toContain("nothing is saved until they click");
    expect(p).toContain("Never propose a use case just because a checkpoint exists");
  });

  it("says an unclear constraint is a real answer", () => {
    expect(p).toContain("If it is still unclear, say that too");
  });
});

describe("a discovery conversation anchored to a record", () => {
  it("names the record and tells the Coach to look it up rather than recite it", () => {
    const p = coachInstructions({
      ...ctx,
      intent: "discovery",
      useCase: { id: "uc-42", title: "Invoice triage" },
    });
    expect(p).toContain("Invoice triage");
    expect(p).toContain("uc-42");
    expect(p).toContain("Call get_use_case with that id");
    // Context the app supplied, not something the conversation claimed — the
    // distinction the Coach has to keep straight to stay groundable.
    expect(p).toContain("context this app gave you");
  });

  it("says nothing about a record when there isn't one", () => {
    const p = coachInstructions({ ...ctx, intent: "discovery" });
    expect(p).not.toContain("### This conversation is anchored to a record");
    expect(p).not.toContain("Call get_use_case with that id");
  });

  // The link is Discovery's; it would be noise in the other modes and is not
  // wired into them.
  it("is not smuggled into the wizard prompt", () => {
    const p = coachInstructions({
      ...ctx,
      intent: "wizard",
      useCase: { id: "uc-42", title: "Invoice triage" },
    });
    expect(p).not.toContain("uc-42");
  });
});


describe("Kate's ROI method", () => {
  const METHOD_MARKER = "## Kate's ROI method";

  it("is taught in the wizard, ROI review, and QA — the modes that have the calculator", () => {
    for (const intent of ["wizard", "roi_review", "qa"] as const) {
      const p = coachInstructions({ ...ctx, intent });
      expect(p, intent).toContain(METHOD_MARKER);
      expect(p, intent).toContain("calculate_roi");
    }
  });

  // Discovery has no calculate_roi, and must not end a fuzzy conversation
  // with a percentage; a mode told about a tool it lacks would try to.
  it("is kept out of discovery", () => {
    const p = coachInstructions({ ...ctx, intent: "discovery" });
    expect(p).not.toContain(METHOD_MARKER);
    expect(p).not.toContain("calculate_roi");
  });

  it("makes the human the only source of numbers, and the tool the only arithmetic", () => {
    const p = coachInstructions({ ...ctx, intent: "wizard" });
    expect(p).toContain("You never supply a number yourself");
    expect(p).toContain("calculate_roi's job, never yours");
    expect(p).toContain("calendar question");
    expect(p).toContain("Hours, never dollars");
  });

  it("keeps elapsed time out of hours saved", () => {
    for (const intent of ["wizard", "roi_review", "qa"] as const) {
      const p = coachInstructions({ ...ctx, intent });
      expect(p, intent).toContain("Three kinds of value");
      expect(p, intent).toContain("Elapsed time is never hours saved");
    }
    const wizard = coachInstructions({ ...ctx, intent: "wizard" });
    expect(wizard).toContain("never call calculate_roi for it");
  });

  it("carries the workshop's judgment calls", () => {
    const p = coachInstructions({ ...ctx, intent: "qa" });
    expect(p).toContain("A negative first year is a result, not a failure");
    expect(p).toContain("Coverage is valued in hours of support recovered");
    expect(p).toContain("separate record with its own revisit date");
    expect(p).toContain("Decommission when tokens exceed value");
  });

  it("turns ROI review into working it out when the record is thin", () => {
    const p = coachInstructions({ ...ctx, intent: "roi_review" });
    expect(p).toContain("don't review a thin record");
    expect(p).toContain("propose_update with what you established");
    expect(p).toContain("you cannot move status and you do not try");
  });
});

describe("course suggestions", () => {
  it("are offered in the wizard and nowhere else", () => {
    expect(coachInstructions({ ...ctx, intent: "wizard" })).toContain(COURSES_MARKER);
    for (const intent of COACH_INTENTS) {
      if (intent === "wizard") continue;
      // suggest_courses is only in the tool table for the wizard. A mode told
      // about a tool it does not have is a mode that describes courses it
      // cannot look up.
      expect(
        coachInstructions({ ...ctx, intent }),
        intent,
      ).not.toContain(COURSES_MARKER);
    }
  });

  it("carries the three claims the feature exists to make", () => {
    const p = coachInstructions({ ...ctx, intent: "wizard" });
    expect(p).toMatch(/\bfree\b/);
    expect(p).toContain("Tom recommends them");
    expect(p).toContain("ONLY the courses it hands back");
  });

  it("tells it to stay quiet rather than reach for the nearest thing", () => {
    const p = coachInstructions({ ...ctx, intent: "wizard" });
    expect(p).toContain("say nothing about courses at all");
    expect(p).toContain("Never before");
    // No duration or level: neither is in the catalogue, so neither may be
    // stated. See lib/ai/courses.
    expect(p).toContain("never state a course's length or level");
  });
});
