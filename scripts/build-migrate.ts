/**
 * The build's migration step: `pnpm build` runs this, then `next build`.
 *
 * Production builds and local builds run `drizzle-kit migrate`. Vercel
 * preview builds skip it, because they share the production database. The
 * rule and the reasons are in src/lib/build-migrations.ts. Either way the
 * decision is printed first, so the Vercel build log shows which one ran.
 *
 * `pnpm db:migrate` is unchanged and always migrates. Use it to apply a
 * migration by hand.
 */
import { spawnSync } from "node:child_process";
import { config } from "dotenv";
import { migrationOnBuild } from "../src/lib/build-migrations";
import { describeTarget } from "./db-target";

// Decide from the environment the build was given, before .env.local is
// loaded: `vercel env pull` writes VERCEL=1 and VERCEL_ENV=development into
// it, which would make a local build look like a Vercel preview.
const plan = migrationOnBuild(process.env);
console.log(plan.reason);

if (plan.action === "stop") process.exit(1);
if (plan.action === "skip") process.exit(0);

// Only so the next line can name the database. drizzle.config.ts loads the
// same file for drizzle-kit, and neither load overrides what is already set.
config({ path: ".env.local" });
config();
console.log(`Migrating ${describeTarget()}`);

const result = spawnSync("drizzle-kit", ["migrate"], { stdio: "inherit" });
if (result.error) {
  console.error(`Could not run drizzle-kit: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
