import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PALETTE, PALETTE_TOKENS } from "./palette";

const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");

function tokenValue(name: string): string | null {
  const m = css.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})\\s*;`));
  return m ? m[1].toLowerCase() : null;
}

describe("PALETTE mirrors globals.css", () => {
  for (const [key, token] of Object.entries(PALETTE_TOKENS)) {
    it(`${key} matches ${token}`, () => {
      expect(tokenValue(token)).toBe(PALETTE[key as keyof typeof PALETTE]);
    });
  }
});
