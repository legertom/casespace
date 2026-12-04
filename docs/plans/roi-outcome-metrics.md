# Outcome metrics: elapsed time is not hours saved

Status: **built 2026-12-04, on branch `roi-outcome-metrics`.** Decisions
taken: 1 (a) — outcome only, staff hours on a linked time-saved record; 2
"Outcome"; 3 inferred from the expected value; 4 unknown, so the changelog
entry carries no credit line. Added while building: changing the value type
on the record page now resets a unit the old type fixed and drops the
period where the new type has none (`unitAfterTypeChange()`,
`periodFor()`, applied in `updateUseCase` and on create). Still open: the
data check in §8, and the eval run.

## The report

Someone logging an IDM workflow found a unit mismatch. The workflow's value
is a service outcome: **how long an IDM case stays open** (about 5.5 days).
It doesn't save staff hours. The form still steers her that way:

- The value-type choice has only **Time saved** and **Revenue**. "Time saved"
  looks like the right pick for "cases close faster", and the hint text says
  so ("Time saved is the common case").
- Once a type is picked, the unit is fixed. `baselineUnitFor("time_saved")`
  returns `"hours"`, and the free-text **Unit** field only shows while the
  type is "Not sure yet" (`use-case-form.tsx`, `record-roi.tsx`). So there's
  nowhere to put "days per case". The baseline box is `type="number"` with
  "hours per month" printed beside it.
- The period select (week/month/quarter/year) turns the baseline into a
  rate, and `calculateRoi()` multiplies it into **hours saved a year** and
  then a year-one ROI % against build hours.

Net effect: 5.5 days of case-open time gets read as 5.5 hours of labour per
period, and the record shows a confident ROI figure built on that. It flows
on to the record page, the proposal card, the REST/MCP `roi.expected/actual`
blocks, the Coach's `calculate_roi` tool, the "scored" bell line
(`actualRoiLine`), and the review packet Kate reads.

## The fix, in one line

Add a third kind of value, **Outcome**: a measure with its own unit (for
example *average elapsed days per case*), reported as a before → after
change. **No hours ROI is ever computed from it.** Time saved stays what it
is now, and its labels now say plainly that it means hands-on staff hours.

## What changes

### 1. Domain — `src/lib/roi.ts` (+ tests)

- `VALUE_TYPES` becomes `["time_saved", "revenue", "outcome"]`.
  - Label: **Outcome** (see decision 2).
  - Description: "The workflow changes how long something takes end to end,
    or how often it goes right: days a case stays open, the same-day
    resolution rate. Measured in its own unit. Not an hours ROI."
  - `time_saved` description is tightened to "Hands-on hours people spend.
    Not how long something takes end to end."
- `baselineUnitFor("outcome")` returns `null`. The person writes the unit,
  and it carries its own basis ("days per case", "% of tickets").
- `calculateRoi()` keeps refusing anything that isn't `time_saved`. The
  refusal reason gets renamed from `not_time_saved` to `no_hours_roi`, with
  text for each type. Outcome's text: "An outcome case is reported as the
  change in its own measure, 5.5 to 2 days per case, not as an hours ROI."
- New pure `outcomeChange(baseline, after, expected?)` returns
  `{ delta, pctChange, direction }`. The direction is inferred from the plan
  (expected below baseline means lower is better), so there's no new column.
  With no expected value it reports the change and makes no judgement.
  `isPositive` stays the human's call, as it is today.
- New `outcomeReadoutLine()` and `outcomeImpactDraft()`, e.g. "Average case
  open time from 5.5 to 2 days per case (64% lower)". The second is a draft
  the person edits, like `netImpactDraft()`.
- New pure `looksLikeElapsedTime(metric, unit)`. It matches
  days/weeks/elapsed/turnaround/open/cycle time/lead time/wait/SLA. The form
  and the record page use it to ask, on a **time-saved** record, "Is this
  hands-on staff time, or how long it takes end to end? If it's end to end,
  pick Outcome." That's a nudge, never a block.
- Tests: the four workshop examples still reproduce exactly (35% / 440% /
  900% / −20%). New cases cover outcome refusal, `outcomeChange` both ways,
  no-expected, zero baseline, and the elapsed-time heuristic (positive and
  negative cases, "hours per ticket" counting as hands-on).

### 2. Schema — one migration

- `ALTER TYPE value_type ADD VALUE 'outcome';` (drizzle-generated from the
  `VALUE_TYPES` change). Nothing else: unit, metric and the three values
  already exist as `baseline_unit`, `baseline_metric`, `baseline_value`,
  `expected_value` and `post_value`.
- No backfill. A new enum value can't be used in the transaction that adds
  it, and nothing does.
- **The prod DB is the dev DB.** `pnpm db:migrate` locally migrates
  production, so generate it, review it, and migrate and deploy together.
  Adding an enum value is backwards-compatible: old code never writes it.

### 3. The form — `src/components/use-case-form.tsx`

- Three choices plus "Not sure yet". The neutral hint stops pushing "time
  saved is the common case". Instead: "Time saved is staff hours. If what
  improves is how long something takes end to end, or how often it goes
  right, that's an outcome."
- **Outcome** shows the free-text **Unit** field beside the number, with a
  placeholder of "days per case" and a few suggestions (days per case, hours
  to first response, % resolved same day). There's no period select. The
  labels become "Today it's" / "Expected after launch" / "Actual after
  launch", each followed by the unit.
- **Time saved** labels say hands-on: "Staff time today (hands-on hours)",
  with the hint "Hours people spend doing it, not how long it takes end to
  end." When `looksLikeElapsedTime(metric)` matches, the nudge shows under
  "What you're measuring" with a one-click "Switch to Outcome".
- Switching type clears a unit that the previous type fixed, so "hours"
  doesn't follow you into Outcome and "days" doesn't get overwritten
  silently.
- Steps 2 and 3 for Outcome show the `outcomeReadoutLine` instead of
  `RoiReadout`, plus one sentence: "No hours ROI for an outcome. The change
  in your measure is the result." Build hours and maintenance are still
  asked. They're cost context and Kate still weighs them.
- "Use the numbers" uses `outcomeImpactDraft` for Outcome.
- The baseline input **stays numeric**, on purpose: the before/after
  comparison needs a number. The fix is a unit field that's always
  reachable beside it. This goes under "Rules that surprise people".

### 4. The record page and the proposal card

- `record-roi.tsx`: show the Unit `InlineField` when the type is null **or**
  Outcome. `withUnit` already prints a free unit without "per period".
  Render the outcome readout in steps 2 and 3. Show the elapsed-time nudge
  for editable time-saved records.
- `proposal-card.tsx`: the outcome readout in place of the hours readout.
- `roi-scored.ts` `actualRoiLine()`: its fallback already prints "5.5 to 2
  days per case". Add the "(64% lower)" from `outcomeChange`. The bell and
  Activity pick it up for free. The audited `roi` field changes text only,
  with no new audit kind.
- `gap-flags.ts`: "No expected value at launch" also fires for a launched
  Outcome record, using the same rule as time saved.

### 5. The Coach and the worksheet paste

- `coach-prompt.ts`: "Two kinds of value" becomes three. Question 9(a) asks
  "Does this give people hours back, or make something faster or better end
  to end?" When someone gives a duration in days, or "how long X stays
  open", the Coach asks whether it's hands-on time or calendar time before
  recording anything. It never passes an elapsed time to `calculate_roi`.
- `roi-tool.ts`: the enum picks up `outcome` automatically. Its description
  and `baselineValue`/`afterValue` descriptions say "hands-on staff hours
  only. Never elapsed or calendar time." The outcome refusal text comes back
  through `ROI_MISSING_TEXT` as it does for revenue.
- `proposal.ts`: the `valueType`/`baselineUnit` descriptions cover outcome
  ("free text including its basis, e.g. 'days per case'").
- `roi-worksheet.ts`: the training module only emits "Productivity" or
  "Revenue". If it says Productivity but the baseline isn't "N h/period",
  **don't set `valueType`**. Leave it null for the person (or the model) to
  choose, rather than forcing time saved.
- `evals/coach-roi.eval.ts`: add an IDM-shaped case ("cases stay open 5.5
  days; with the workflow about 2"). The Coach should propose `outcome` with
  unit "days per case" and not call `calculate_roi` with days. A second case
  with mixed "takes 3 hours of agent time and the case is open 5 days"
  should come back as time saved = 3 h with the elapsed time described, not
  computed. `pnpm eval` costs money, so it runs once, deliberately, at the
  end.

### 6. The API, MCP and validation

- `use-case-input.ts` and the REST/MCP zod schemas pick up the enum.
- `api-serializers.ts`: `roi.expected/actual` stay null for outcome. Add
  `roi.change: { expected, actual }` from `outcomeChange`. That's additive,
  so existing clients are unaffected. Update `docs/integrations/rest-api.md`
  and `mcp.md`.

### 7. Docs and changelog (same commit as the feature)

- `docs/concepts/gates-and-roi.md`: three kinds of value. Under "Rules that
  surprise people", add **"Elapsed time is never hours saved."** A case
  open 5.5 days isn't 5.5 hours of anyone's time, so Outcome reports the
  change and computes no ROI %. Also add **"The baseline is a number, the
  unit is beside it."** Bump `updated:`.
- Touch-ups: `features/record.md`, `features/logging-a-use-case.md`,
  `features/coach.md`.
- `docs/changelog.md` under the ship date: "If your workflow makes something
  faster end to end (days a case stays open) rather than saving people
  hours, you can now log it as an **Outcome** in its own unit. Casespace no
  longer turns elapsed time into an hours-saved ROI." Add `Requested by:
  <name>` and `Feedback: <id>` if it came in through the app (see decision
  4).
- No change to `roiComplete()` / `roiGaps()`. The bar for the 15 is
  untouched. An Outcome record is confirmed on its measured change and
  Kate's judgement, the same as a revenue record today.

### 8. Existing records (data check, read-only)

Before shipping, list the records that are probably already mis-scored:
`value_type = 'time_saved'` where `baseline_metric` or `baseline_unit`
matches the elapsed-time heuristic, plus the IDM record itself. Don't
auto-convert them. Tom (or the owners) re-picks Outcome on each one. A
changed actual line rings the "scored" bell as usual, which is the right
signal for Kate. (This query couldn't run from the planning session. It
needs your go-ahead to read production.)

## Order of work

1. `roi.ts` domain + tests (the contract).
2. Migration + `use-case-input` / proposal / API schemas.
3. Form, record page, proposal card, `roi-scored`, gap flags.
4. Coach prompt, tool descriptions, worksheet parser + tests.
5. Docs + changelog. `pnpm typecheck && pnpm test`, then click through all
   three types in the dev server.
6. Eval run (one, deliberate). Data check. Migrate and deploy together.

Rough size: one focused day, 3–4 commits.

## Decisions

1. **Staff hours on an Outcome record.** An IDM workflow may *also* free
   some agent time.
   - (a) **Recommended:** Outcome only in this change. Hours saved, if real,
     go on a linked Time-saved record with its own baseline. That's the
     Coach's existing "claim what's measurable as its own record" guidance.
     No new columns, and the checklist stays one measure per record.
   - (b) Add an optional "staff hours saved" track to Outcome records (labour
     baseline, expected, actual and period: four nullable columns) that
     computes an hours ROI from those hours only. It matches "separately
     from labour time" literally, but doubles the ROI section's surface.
2. **Name.** "Outcome" (recommended: short, and it reads as a sibling of
   Time saved and Revenue), "Service outcome", or "Faster / better
   service".
3. **Direction.** Inferred from the plan (recommended, no column), or an
   explicit "lower is better / higher is better" toggle.
4. **Credit.** Who reported it, and was it an in-app report (a feedback
   id)? The changelog credits them only if we know.
