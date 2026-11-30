import { describe, expect, it } from "vitest";
import { migrationOnBuild } from "./build-migrations";

describe("migrationOnBuild", () => {
  it("migrates a build that isn't on Vercel, as local builds always have", () => {
    expect(migrationOnBuild({}).action).toBe("migrate");
    expect(
      migrationOnBuild({ DATABASE_URL: "postgresql://localhost/casespace" })
        .action,
    ).toBe("migrate");
  });

  it("migrates a Vercel production build", () => {
    expect(
      migrationOnBuild({ VERCEL: "1", VERCEL_ENV: "production" }).action,
    ).toBe("migrate");
  });

  it("skips a preview build, which shares the production database", () => {
    const plan = migrationOnBuild({ VERCEL: "1", VERCEL_ENV: "preview" });
    expect(plan.action).toBe("skip");
    expect(plan.reason).toContain("VERCEL_ENV=preview");
  });

  it("skips a development build too", () => {
    expect(
      migrationOnBuild({ VERCEL: "1", VERCEL_ENV: "development" }).action,
    ).toBe("skip");
  });

  it("stops a Vercel build that can't say which environment it is", () => {
    expect(migrationOnBuild({ VERCEL: "1" }).action).toBe("stop");
    expect(migrationOnBuild({ VERCEL: "1", VERCEL_ENV: "" }).action).toBe(
      "stop",
    );
  });

  it("goes by VERCEL, so a stray VERCEL_ENV off Vercel still migrates", () => {
    expect(migrationOnBuild({ VERCEL_ENV: "preview" }).action).toBe("migrate");
  });

  it("matches production exactly", () => {
    expect(
      migrationOnBuild({ VERCEL: "1", VERCEL_ENV: "Production" }).action,
    ).toBe("skip");
  });

  it("always says why, for the build log", () => {
    for (const env of [
      {},
      { VERCEL: "1", VERCEL_ENV: "production" },
      { VERCEL: "1", VERCEL_ENV: "preview" },
      { VERCEL: "1" },
    ]) {
      expect(migrationOnBuild(env).reason.length).toBeGreaterThan(0);
    }
  });
});
