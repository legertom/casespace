---
title: Program (the dashboard)
surface: /dashboard
audience: everyone
updated: 2026-12-13
code:
  - src/components/program/program-nav.tsx
  - src/lib/pipeline-ramp.ts
  - src/app/(app)/dashboard/page.tsx
  - src/server/dashboard-queries.ts
  - src/db/scopes.ts
  - src/components/dashboard/program-dashboard.tsx
  - src/components/dashboard/pipeline-conversion.tsx
  - src/components/dashboard/pipeline-switcher.tsx
  - src/lib/pipeline-chart.ts
  - src/lib/platform-queue.ts
  - src/server/actions-preferences.ts
  - src/server/dashboard-queries.ts
  - src/lib/team-coverage.ts
  - src/server/identity.ts
  - src/lib/ready-to-confirm.ts
---

# Program (the dashboard)

The program scoreboard — **Program** in the header. Open to everyone — every
number here is visible to every authenticated user. Its tabs are Overview
(this page), [Goals](goals.md), [Pipeline drawings](graphs.md) and
[Snapshot](snapshot.md); each is still its own URL.

Until December 2026 this was also the home page. [Home](home.md) is now the
showcase of what the program has achieved, for the whole company; this page
is where the program is run.

**Every number on this page counts program records only.** Anyone at Clever
can log a use case; records owned outside the AI Leads roster are community
submissions and are excluded from all of it — see
[counting rules](../concepts/counting-rules.md#program-and-community). One
predicate, `IN_PROGRAM_ALIVE` in `src/db/scopes.ts`, backs every query here.

## The sections, in order

### The two numbers

The 45 and the 15 against their targets, with **in flight** beside them:
records logged but not yet Qualified, and how many of those already have all
four documented gates met. In flight is never folded into either number, and
nothing computes ahead/behind — see [counting rules](../concepts/counting-rules.md).

### The pipeline

Two drawings of the same seven counts, and **you pick which one you see**.
The choice is remembered on your user row (`users.pipeline_chart`), so it
follows you between devices rather than living in a cookie. Everyone starts
on **Funnel**.

- **Funnel** — bar length is how many records reached that stage *or any
  stage beyond it*, with the step conversion from the stage above. Steps
  under 60% are flagged.
- **Platforms** — a transit line: one station per status, one standing figure
  for every record waiting there now. A crowd wraps into ranks of eight
  (`queueRanks()`), spread evenly rather than filling the front rank first,
  because a greedy fill leaves one figure standing alone in the back rank and
  that reads as a rendering bug.

Both are rendered on the server and handed to the switcher, so changing view
costs a click and not a page load. Every stage in either drawing clicks
through to its own records.

The reasoning behind both, and the twenty-four drawings that lost, is at
[/graphs](graphs.md).

### The 15, by ELT owner

Confirmed wins against each ELT org's target. Owners are clickable through to
their records. Departments with no confirmed owner appear as
**unallocated** — an honest gap, not an assignment. When per-org targets stop
summing to 15 a warning appears; it never blocks.

### Coverage by team

Which teams' AI Leads have logged work and which haven't. This is the "who
hasn't started" view. A row counts the program records its leads own or
authored — the same records their own page lists — at **every** status: the
one place the program asks "did they start", not "did they finish". Each dot
is one of the two workflows per lead.

### Movement this week

Status changes in the last seven days, read straight from `status_changes` —
who moved what, from where to where. The same history the
[weekly post](whats-new.md) is written from.

### Needs attention

- **Ready for Confirmed Positive ROI** — Qualified, with the ROI
  checklist complete, longest-qualified first: Kate's decisions about the
  15 (`isReadyToConfirm()` in `src/lib/ready-to-confirm.ts`, the same rule
  as the **Ready to confirm** badge and
  [its notification](notifications.md#who-hears-that-a-record-is-ready-to-confirm)).
  Shown only when something is on it — an empty queue is the normal state.
- **Stale** — a record that has sat in its current status for ≥ 21 days
  (`app_settings.stale_days`, `isStale()`).
- **Launched, ROI not yet scored** — the pipeline of future confirmed wins.
- **Revisit date passed** — Kate's step 6: the date set for measuring
  actual ROI has passed and no actual number is on the record
  (`isRevisitDue()` in `src/lib/roi.ts`; a confirmed record never shows
  here). The same list reaches the Coach through `get_progress`, so "work
  the overdue revisits" is a question it can answer.

### Community submissions

**Admins only.** A count of records outside the program, the most
recent few by title, and a link to `/use-cases?program=community`. It sits
here rather than beside the two numbers on purpose: it must never read as a
third program number.

This is the surface community records reach admins through, in place of the
notification bell — see [notifications](notifications.md). Hiding the card
from non-admins is **chrome gating, not a read exception**: it is a queue of
decisions only an admin can make, and every record on it is public in the
casebook.

## Rules that surprise people

**Coverage by team counts the leads' records, not the Team field.** A
lead's record fills a dot on their row whatever its Team field says — blank
included, which is how the Coach often leaves it. The other way round, a
record filed under a team that credits none of its leads fills nothing:
a team whose lead logged nothing but whose colleagues logged three things
reads as zero, in flag red — which is the point: the target is two workflows
per *assigned AI Lead*, and work nobody committed to should not discharge a
commitment. Community records a lead only co-authored don't count either.

**A lead on two teams can fill a dot on both rows with one record.** The
Team field decides only between a lead's own rows: filed under one of them,
it counts there alone. Filed nowhere, it counts on each — the dots can't
guess which function it was for, so set the Team field to place it.

**Movement and the weekly post filter on the record's current flag, not the
flag it had at the time.** Taking a record out of the program erases its
history from Movement, and re-drafting an old What's New week after a flip
produces different prose than the post people already read.

**A figure is always the same size.** A busier station stands deeper, never
denser — the count of ranks is the encoding, and one record looks like one
record wherever it is. Past roughly sixteen at a single station the crowd
reads as an area rather than a queue length, which is why the count sits
under every platform in numerals.

**Funnel bars are two-tone, and the solid part is the clickable one.** The
pale bar is how many reached that stage or beyond; the solid bar inside it is
how many are sitting there now, which is what the row's link delivers. A
single-tone funnel would show one number and hand you a different one on
click. The invariant — solid never exceeds pale — is asserted in
`pipeline-conversion.test.ts`.

**Funnel widths cannot warn you.** Reaching a stage or beyond is a suffix sum,
so it only ever falls along the pipeline: the funnel narrows tidily whatever
the data does. Platforms is the drawing that can look wrong, which is the
whole reason both are offered rather than one being settled on.

**A funnel implies "passed through"; this shows "at or beyond".** An admin can
move a record from any status to any other, including straight to Confirmed
Positive ROI without it ever being Qualified. The widths stay true of the
casebook right now, but the conversion percentages are computed from that
snapshot rather than from the transitions in `status_changes`. Reading them as
real conversion needs that query first.

**Viewers can set this, and only this.** Viewers are read-only everywhere
else; the preference is the exception, because it writes nothing about the
program and shows nobody anything they could not already see.

**A figure is always the same size** in Platforms. A busier station stands
deeper, never denser, so one record looks like one record wherever it is. Past
roughly sixteen at a single station the crowd reads as an area rather than a
queue length, which is why the count sits under every platform in numerals.

## Who can do what

Read-only for everyone, all roles. Nothing on this page is editable — the
numbers change by records changing. One section, **Community submissions**, is
shown to admins only, for the reason given above.

## Related

- [Counting rules](../concepts/counting-rules.md)
- [People, roster, and ELT](../concepts/people-and-elt.md)
- [`GET /api/v1/progress`](../integrations/rest-api.md) — the same report as JSON
