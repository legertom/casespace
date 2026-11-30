/**
 * Whether a build applies pending migrations before `next build`. The build
 * script (scripts/build-migrate.ts) asks this and does what it says. Pure,
 * so the rule is unit-tested rather than buried in a package.json one-liner.
 *
 * **Only production builds migrate on Vercel.** The Neon integration has
 * preview branching off, so every preview deployment shares production's
 * `DATABASE_URL`. While every build migrated, pushing a branch with a new
 * migration changed the production database before anyone had reviewed or
 * merged it: a PR's preview build applied it, and production went on running
 * code that knew nothing of it. So a preview now skips, and the migration
 * lands when the PR merges and production builds.
 *
 * The price is that a preview of a PR that changes the schema runs its new
 * code against the un-migrated production database, and can error until it
 * merges. Neon preview branching (a database branch per preview) would remove
 * both problems.
 *
 * Off Vercel, a build migrates as it always has: whatever `DATABASE_URL`
 * points at is the database the person running it chose.
 *
 * On Vercel with no `VERCEL_ENV`, the build stops rather than guess. Vercel
 * only exposes `VERCEL_ENV` while "Automatically expose System Environment
 * Variables" is on. Guessing "skip" would let production deploy new code onto
 * an un-migrated schema without a word. Guessing "migrate" would let previews
 * migrate production again. A failed build is loud, and the deployment
 * already serving stays up.
 */

/** The build's environment: `process.env`, or a stand-in for it in tests. */
export type BuildEnv = Readonly<Record<string, string | undefined>>;

export type BuildMigration =
  | { action: "migrate"; reason: string }
  | { action: "skip"; reason: string }
  | { action: "stop"; reason: string };

export function migrationOnBuild(env: BuildEnv): BuildMigration {
  // Vercel sets VERCEL=1 on its builds. (So does `vercel env pull`, in
  // .env.local, which is why the build script decides before loading it.)
  if (!env.VERCEL) {
    return {
      action: "migrate",
      reason: "Migrating: not a Vercel build.",
    };
  }
  const target = env.VERCEL_ENV;
  if (!target) {
    return {
      action: "stop",
      reason:
        "Stopping: VERCEL is set but VERCEL_ENV is not, so this build can't " +
        "tell production from a preview. Turn on \"Automatically expose " +
        "System Environment Variables\" in the Vercel project's settings.",
    };
  }
  if (target === "production") {
    return {
      action: "migrate",
      reason: "Migrating: a Vercel production build.",
    };
  }
  return {
    action: "skip",
    reason:
      `Skipping migrations: VERCEL_ENV=${target}, and non-production ` +
      "builds share the production database. Migrations apply when this " +
      "reaches production.",
  };
}
