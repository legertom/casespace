---
title: Deploying
audience: engineering
updated: 2026-11-30
code:
  - vercel.json
  - package.json
  - drizzle.config.ts
  - scripts/build-migrate.ts
  - src/lib/build-migrations.ts
---

# Deploying

Vercel. The build is `tsx scripts/build-migrate.ts && next build`. The
first step runs `drizzle-kit migrate` on production builds only, so
**production deploys migrate themselves and preview deploys don't**. The
build log says which one happened before `next build` starts.

## First-time setup

1. **Import the repo** in Vercel (or `vercel link`).

2. **Database** — install the Neon integration (`vercel integration add neon`
   or the dashboard); it provisions `DATABASE_URL`. Create the schema and run
   the seed once against production:
   ```bash
   pnpm dotenv -e prod.env -- pnpm db:migrate:steps
   pnpm dotenv -e prod.env -- pnpm db:seed
   ```
   The first command matters on a brand-new database: the build's own
   `drizzle-kit migrate` cannot apply the whole migration chain at once — see
   [data and seeds](data-and-seeds.md#migrations). Rebuilding after a loss is
   the same two commands with a restore between them:
   [backup and restore](backup.md#rebuilding-from-one).

3. **Auth** — create a Google OAuth client (Google Cloud Console → OAuth 2.0
   client, web application) with redirect URI
   `https://<your-domain>/api/auth/callback/google`. Set `AUTH_GOOGLE_ID`,
   `AUTH_GOOGLE_SECRET`, and a generated `AUTH_SECRET`.

4. **AI** — enable AI Gateway on the project, or set `AI_GATEWAY_API_KEY`.
   Without it the Coach and notes parsing degrade to polite notices, the
   weekly post is skipped entirely, and everything else works.

5. **Cron** — `vercel.json` schedules `/api/cron/whats-new` for Mondays 13:00
   UTC and `/api/cron/backup` daily at 07:00 UTC. Set `CRON_SECRET`; Vercel
   sends it as the Authorization bearer automatically.

6. **Backup storage** — create a **private** Blob store and connect it to
   production only, which sets `BLOB_READ_WRITE_TOKEN`:
   ```bash
   vercel blob create-store casespace-backups --access private -e production
   ```
   Without it the daily backup saves nothing and the Backup page says so.
   **This command, like `vercel link`, rewrites `.env.local`** from the
   project's Development environment — including `DATABASE_URL`. Check where
   it points afterwards, before running anything else.

7. **Do not set `AUTH_DEV_LOGIN`.** It is also hard-disabled outside
   development builds, but don't rely on that.

## Environment variables

| Variable | Required | For |
|---|---|---|
| `DATABASE_URL` | ✅ | Neon/Postgres |
| `AUTH_SECRET` | ✅ | Auth.js session encryption |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | ✅ | Google sign-in |
| `AI_GATEWAY_API_KEY` | — | Coach, notes parsing, weekly post |
| `CRON_SECRET` | — | Required for the weekly post and the daily backup to run |
| `BLOB_READ_WRITE_TOKEN` | — | The daily backup's storage. Set by connecting the Blob store; production only |
| `AUTH_DEV_LOGIN` | — | **Development only** |

On Vercel, `VERCEL_OIDC_TOKEN` satisfies gateway auth in place of
`AI_GATEWAY_API_KEY`.

## Because local points at production

`.env.local` on the primary dev machine shares `prod.env`'s `DATABASE_URL`.
A local `pnpm db:migrate` therefore lands on the production database, and
production will be running the *old* code until you deploy. **Migrate and
deploy in the same breath**, or point local at a local database — see
[local development](local-dev.md).

`drizzle.config.ts` loads `.env.local` through dotenv, which does **not**
override variables already set in the environment. So an inline override
genuinely wins, and this is the safe way to apply a migration locally:

```bash
DATABASE_URL=postgresql://localhost:5432/casespace pnpm db:migrate
```

Never run `pnpm db:migrate` bare on that machine. A local `pnpm build`
migrates too, because only Vercel previews skip, so the same caution applies
to it.

### Rolling back a role change

Reverting the code is safe but not total: an added enum value and an added
column both stay (see [data and seeds](data-and-seeds.md#migrations)). Rows
already written with a newer role would be read by older code as an unknown
role, which fails every permission check — so they degrade to **read-only**,
not to elevated access. To close the app back up without a deploy, use the
`open_to_employees` switch in
[authentication](../integrations/auth.md#the-kill-switch).

## Rules that surprise people

**Preview builds don't migrate, so a schema change can break its own
preview.** The Neon integration has preview branching off, which means every
preview deployment uses the production `DATABASE_URL`. When every build
migrated, pushing a branch was enough to change the production database:
on 2026-11-20 a PR's preview build applied its migration to production while
the PR was still open. So only production builds migrate now (the rule is in
`src/lib/build-migrations.ts`). The price: a preview of a PR that adds or
changes columns runs the new code against the old schema and can error until
it merges. That's expected, not a bug in the PR. Turning on Neon preview
branching (a database branch for each preview) would fix both problems, but
the option looked unavailable on the Free plan.

**A Vercel build that can't tell production from a preview fails.** It reads
`VERCEL_ENV`, which Vercel exposes only while "Automatically expose System
Environment Variables" is on in the project settings. Without it the build
stops at the migration step with that message instead of guessing. Guessing
"skip" would let production deploy new code onto an un-migrated database
without a word, and guessing "migrate" would let previews migrate production
again. While the build is failed, the deployment that's already live keeps
serving.

**`pnpm db:migrate` still migrates wherever it's pointed.** The rule only
covers the build. Applying a migration by hand works as it always has, with
the same care about [what local points at](#because-local-points-at-production).

## Related

- [Local development](local-dev.md)
- [Data and seeds](data-and-seeds.md)
- [Cron](../integrations/cron.md)
