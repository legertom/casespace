import { describe, expect, it } from "vitest";
import { isDeleteConfirmed } from "./trash";

describe("typing delete to confirm", () => {
  it("accepts the word", () => {
    expect(isDeleteConfirmed("delete")).toBe(true);
  });

  it("forgives case and surrounding spaces", () => {
    expect(isDeleteConfirmed("Delete")).toBe(true);
    expect(isDeleteConfirmed("DELETE")).toBe(true);
    expect(isDeleteConfirmed("  delete ")).toBe(true);
  });

  it("refuses anything else", () => {
    expect(isDeleteConfirmed("")).toBe(false);
    expect(isDeleteConfirmed(null)).toBe(false);
    expect(isDeleteConfirmed(undefined)).toBe(false);
    expect(isDeleteConfirmed("del")).toBe(false);
    expect(isDeleteConfirmed("deleted")).toBe(false);
    expect(isDeleteConfirmed("delete it")).toBe(false);
    expect(isDeleteConfirmed("yes")).toBe(false);
  });
});
