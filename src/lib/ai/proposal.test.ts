import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  proposalChangesSchema,
  proposalPatchToUpdateInput,
  proposalSchema,
  updateProposalSchema,
} from "./proposal";

/**
 * An edit changes what it names and nothing else.
 *
 * Until 2026-12-02 the edit schema was `proposalSchema.partial()`, and Zod 4
 * fills a `.default()` in even behind `.partial()`. So an edit naming only an
 * ROI number arrived with five empty lists attached, and an empty list in a
 * patch clears: every accepted Coach edit wiped the record's authors, tools,
 * links, approaches and steps. These tests are that bug, held shut.
 */
describe("a proposed edit", () => {
  it("parses to nothing when it names nothing", () => {
    expect(proposalChangesSchema.parse({})).toEqual({});
  });

  it("carries no field the proposal did not name", () => {
    const named = { postValue: 4, roiStatus: "complete" as const };
    expect(proposalChangesSchema.parse(named)).toEqual(named);
    expect(proposalPatchToUpdateInput(proposalChangesSchema.parse(named))).toEqual(
      named,
    );
  });

  // The guard for the next field: whatever gets a default on a new record
  // must still be absent from an edit that leaves it out.
  it("leaves out every field the new-record schema defaults", () => {
    const defaulted = Object.entries(proposalSchema.shape)
      .filter(([, field]) => field instanceof z.ZodDefault)
      .map(([key]) => key);
    expect(defaulted.sort()).toEqual([
      "aiTools",
      "approaches",
      "authors",
      "currentSteps",
      "urls",
    ]);
    const parsed = proposalChangesSchema.parse({ title: "Renamed" });
    for (const key of defaulted) expect(parsed).not.toHaveProperty(key);
    const patch = proposalPatchToUpdateInput(parsed);
    for (const key of defaulted) expect(patch).not.toHaveProperty(key);
  });

  it("is what the Coach's tool validates with", () => {
    const parsed = updateProposalSchema.parse({
      id: "uc-1",
      reason: "The measurement came in.",
      changes: { postValue: 2 },
    });
    expect(parsed.changes).toEqual({ postValue: 2 });
  });

  // Clearing a list is still possible — but only by saying so.
  it("clears a list only when the edit names it, empty", () => {
    const patch = proposalPatchToUpdateInput(
      proposalChangesSchema.parse({ authors: [], aiTools: ["Claude"] }),
    );
    expect(patch).toEqual({ authors: [], aiTools: ["Claude"] });
  });

  it("keeps each list's limits and its description for the model", () => {
    expect(
      proposalChangesSchema.safeParse({ authors: Array(21).fill("A") }).success,
    ).toBe(false);
    expect(
      proposalChangesSchema.safeParse({
        urls: [{ url: "javascript:alert(1)" }],
      }).success,
    ).toBe(false);
    const json = z.toJSONSchema(proposalChangesSchema, { io: "input" }) as {
      properties: Record<string, { description?: string; default?: unknown }>;
      required?: string[];
    };
    for (const key of ["authors", "aiTools", "urls", "approaches", "currentSteps"]) {
      expect(json.properties[key].description, key).toBeTruthy();
      expect(json.properties[key], key).not.toHaveProperty("default");
    }
    expect(json.required ?? []).toEqual([]);
  });
});

describe("a new-record proposal", () => {
  it("still defaults its lists to empty", () => {
    const parsed = proposalSchema.parse({ title: "T", description: "D" });
    expect(parsed.authors).toEqual([]);
    expect(parsed.aiTools).toEqual([]);
    expect(parsed.urls).toEqual([]);
    expect(parsed.approaches).toEqual([]);
    expect(parsed.currentSteps).toEqual([]);
  });
});
