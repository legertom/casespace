# Handoff: finishing "Outcome" (elapsed time is not hours saved)

For the agent picking this up. Branch: **`roi-outcome-metrics`** (pushed).
Read [roi-outcome-metrics.md](roi-outcome-metrics.md) first. It has the
original report, the design, and the decisions Tom took. Then read
`AGENTS.md`.

## Where it stands

**Built.** Typecheck is clean and all `pnpm test` suites pass (746 tests).
The branch adds a third kind of value, **Outcome**: a measure in its own
unit ("days per case") reported as a before → after change, never as an
hours ROI. What it includes:

- Domain logic and tests in `src/lib/roi.ts`: `outcomeChange`,
  `fmtOutcomeChange`, `outcomeImpactDraft`, `looksLikeElapsedTime`,
  `unitAfterTypeChange` and `periodFor`.
- The form (`src/components/use-case-form.tsx`), the record page
  (`src/components/record/record-roi.tsx`), the new
  `src/components/record/outcome-readout.tsx`, and the Coach proposal card.
- The Coach prompt, the `calculate_roi` tool, the worksheet-paste parser,
  the Activity/bell line (`roi-scored.ts`), gap flags, and the REST/MCP
  shape (new `roi.change`).
- Migration `drizzle/0026_outcome_value_type.sql`, a single statement:
  `ALTER TYPE value_type ADD VALUE 'outcome'`.
- Docs and the changelog entry (2026-12-04).

**Not done:**

1. Nobody has looked at it in a browser.
2. The two new Coach evals haven't run.
3. Nobody has checked prod for records that are already mis-scored.
4. The changelog has no credit line.
5. No PR, no deploy, and the migration hasn't been applied.

## ⚠️ Read before touching anything: the dev DB is production

`.env.local` points at the **production** database. So:

- **Don't run `pnpm db:migrate` or `pnpm build` locally.** Both apply
  `0026` to production (`scripts/build-migrate.ts` migrates on local
  builds). The migration is additive and safe, but it should land with the
  deploy, not before it.
- **Don't save an Outcome record from the local dev server.** Prod doesn't
  have the enum value yet, so the save fails with a Postgres enum error. If
  the migration *has* been applied, the save writes a real record to
  production. Fill the form in to look at it, then navigate away without
  saving.
- Read-only looking around in dev is fine; that's how this repo is
  normally developed.

## 1. Check it in the browser

Run `pnpm dev`, or `preview_start` with `name: "dev"` from
`.claude/launch.json`, then sign in with the **Dev sign-in** box on
`/signin` using an allowed `@clever.com` email. Tom has to do the sign-in
in your browser pane himself.

On **`/use-cases/new/form`**, in the "Success & ROI" section:

- [ ] The kind-of-value buttons read **Time saved · Outcome · Revenue · Not
      sure yet**, in that order.
- [ ] With nothing picked, the hint mentions outcomes ("how long something
      takes end to end…").
- [ ] **Time saved:** the baseline label is "Staff time today" with a
      hands-on-hours hint, and there's no Unit box.
      - Type *"How long an IDM case stays open"* in "What you're
        measuring". A note appears with a **Switch to Outcome** button.
      - Click it. The type changes to Outcome.
      - Type *"Hours BizOps spends pulling metrics per month"* instead. No
        note appears.
- [ ] **Outcome:** a Unit box shows (placeholder "days per case") and
      there's no period select.
      - Enter baseline 5.5, unit `days per case`, expected 2. Step 2 shows
        an "Expected change" box reading **5.5 → 2 days per case (64%
        lower)**, with no ROI %, payback or hours.
      - Enter actual 3. Step 3 shows "Actual change … (45% lower)" and
        "Expected was …".
      - **Use the numbers** fills the net-impact box with a sentence in
        days, with no hours.
      - Enter actual 6. The change shows in the flag colour, with the
        "didn't move the way the plan said" note.
- [ ] **Revenue:** unchanged. "%" sits beside the boxes and the text says
      there's no percentage.
- [ ] **Time saved with the workshop numbers** (baseline 10/month, expected
      1, build 80, maintenance 20): the ROI readout still says **35%**,
      payback about 9 months, year two 440%.
- [ ] Switching Time saved → Outcome leaves the Unit box empty, not
      "hours".
- [ ] Narrow the window (`resize_window` preset mobile). The nudge and the
      Unit box wrap cleanly.

On an **existing record's page** (`/use-cases/<id>`, in the "Success & ROI"
panel), pick one you can edit:

- [ ] The "Kind of value" select offers Outcome.
- [ ] A time-saved record whose "Measuring" text sounds like elapsed time
      shows the note.
- [ ] Don't change the type on a real record until the migration is live
      (see the warning above).

Also check `read_console_messages` and `preview_logs` for errors.

If something's wrong, fix it in `src/lib/roi.ts` first if it's logic (and
keep `src/lib/roi.test.ts` green), otherwise in the component.

## 2. Run the two new Coach evals (costs money, so run them once)

`pnpm eval` runs real models. Run only the ROI file:

```bash
pnpm vitest run --config vitest.eval.config.ts evals/coach-roi.eval.ts
```

The new cases are *"logs case-open days as an outcome, not as hours saved"*
(wizard) and *"won't compute an hours ROI from elapsed days when asked for
one"* (QA). If they fail, the fix is almost always the prompt wording in
`src/lib/ai/coach-prompt.ts` (the "Three kinds of value" and "Elapsed time
is never hours saved" bullets, and question 9(a)) or the tool descriptions
in `src/lib/ai/roi-tool.ts` / `src/lib/ai/proposal.ts`. Don't loosen the
assertions to make them pass. See `docs/operations/evals.md`.

## 3. Find records that are already mis-scored (read-only, ask Tom first)

Run this against prod, **read-only**, and only with Tom's go-ahead. The
planning session's attempt was blocked for lack of permission.

```sql
set default_transaction_read_only = on;
select id, title, status, value_type, baseline_metric, baseline_value,
       baseline_unit, baseline_period, expected_value, post_value
from use_cases
where value_type = 'time_saved'
  and (baseline_metric ~* '(day|week|elapsed|turn ?around|cycle time|lead time|time to |stays? open|open for|wait|queue|sla|resolution time|response time)'
       or title ~* 'IDM')
order by status, title;
```

Give Tom the list. **Don't convert anything automatically.** After the
deploy, the owners (or Tom) re-pick **Outcome** on each record and write a
unit. That edit resets the unit and period by itself
(`unitAfterTypeChange` / `periodFor` in `updateUseCase`). If the record has
an actual value, the change rings the admins' "scored" bell. That's
intended, because Kate should see the corrected figure.

## 4. Changelog credit

The 2026-12-04 entry in `docs/changelog.md` has no `Requested by:` line,
because we don't know who reported this. Ask Tom for the reporter's name
(as the directory spells it) and, if it came through the in-app feedback
button, the feedback id, so you can add `Feedback: <id>`. Never invent
either.

## 5. Ship

1. Open a PR from `roi-outcome-metrics` to `main`. The description should
   say plainly that **merging deploys migration 0026 to production** and
   that it's additive.
2. When it merges, the production build applies `0026`
   (`scripts/build-migrate.ts`; preview builds skip it). Confirm in the
   Vercel build log that it says it's migrating.
3. After the deploy, have the IDM record (and anything from step 3)
   re-typed to Outcome.

## One API change to mention in the PR

A revenue record's `roi.expected.missing` / `roi.actual.missing` is now
`revenue_case` instead of `not_time_saved`. Outcome records get
`outcome_case`, plus the new additive `roi.change`. This is documented in
`docs/integrations/rest-api.md`. Anything outside this repo that matched on
`not_time_saved` would need updating; nothing inside it does.
