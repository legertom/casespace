---
title: Home
surface: /
audience: everyone
updated: 2026-12-13
code:
  - src/app/(app)/page.tsx
  - src/lib/showcase.ts
  - src/server/showcase-queries.ts
  - src/server/actions-showcase.ts
  - src/components/showcase/showcase-cards.tsx
  - src/components/record/feature-toggle.tsx
  - src/components/dashboard/pipeline-conversion.tsx
---

# Home

The showcase: what Clever has built with AI, who built it, and the time it
gives back. This is where sign-in lands you, and where someone who has just
heard about the program at an all-hands should land too. Running the program
— the pipeline, ELT owners, coverage, what needs attention — lives on
[Program](dashboard.md).

## What's on it

- **The hero.** How many workflows are documented and how many have
  confirmed positive ROI, how many people across how many departments built
  them, and about how many hours a year they give back. Under it, a quiet
  line of progress toward the program's goal (45 and 15 by December 31).
- **In the spotlight.** The workflows an admin chose to feature, as short
  stories: who built it, where, what it does, and what changed — hours a year
  and the before → after for a confirmed win, "ROI being measured" for one
  that is Qualified.
- **More confirmed wins.** Every other confirmed record, newest first.
- **Where AI is working.** Documented workflows by department; the warm part
  of each bar is confirmed ROI, labelled **ROI+** ("2 ROI+") so it doesn't
  read as "confirmed documented". Each row opens the casebook filtered to that
  department.
- **The people behind it.** Everyone credited on a documented workflow, with
  their photo once they have signed in to CaseSpace.
- **The pipeline.** The funnel from Program: every workflow in the program,
  how many reached each stage or beyond, the step conversion between stages,
  and the dashed Qualified gate. Each stage opens the casebook filtered to it,
  with a link to the rest of Program.
- **Your use cases**, if you can log one (admins skip this; they run the
  program from Program), and a call to log a new one.

## Who can do what

| Role | Can |
|---|---|
| Viewer | See everything on the page |
| Employee / AI Lead | The same, plus **Log a use case** and their own records |
| Admin | The same, minus "Your use cases" — plus **Feature on the home page** on any record |

## How to feature a workflow

1. Open the record.
2. In the **Program** box in its sidebar (admins only), tick **Feature on
   the home page**.
3. It joins the spotlight after the ones already there. Untick to remove it.
   Up to six at a time.

## Rules that surprise people

**The hours total counts confirmed, time-saving workflows only, from their
measured numbers.** It adds each confirmed record's hours saved a year,
computed from its baseline and its measured after-value — the same figure
its record page shows. It never reads the written notes, which can disagree
with each other and with the numbers. Outcome and revenue records don't add
to it: days a case stays open are not hours anyone spent. So a confirmed win
with no measured after-value is in the count of wins but not in the hours,
and the page says how many records the total rests on.

**The spotlight is picked, not ranked.** Its order is the order an admin
featured things in. Nothing on the page sorts workflows or people by hours or
by anything else — no podium, no "top three". The people wall is
alphabetical and carries no counts. That is the program's no-gamification
rule, applied.

**The first spotlight card is wider.** That is layout, not a verdict — it is
simply the first one featured.

**A net-impact sentence with a dollar figure never appears here.** Dollars
stay off open pages. The spotlight shows hours and the before → after, and a
record's own page withholds a dollar-bearing sentence from anyone who can't
edit it (see [the record page](record.md)).

**The featured list needs no migration.** It is stored in `app_settings` under
`featured_use_cases`, an ordered list of record ids. A deleted record simply
drops out of the spotlight.

**"Your use cases" ignores the casebook's program filter.** The
[casebook](casebook.md) defaults to program records, but your own list here
always shows everything that credits you, community records included. Hiding
someone's first submission from them is the one thing that default must never
do.

**Home and `/dashboard` used to show the same thing.** Until December 2026
the home page *was* the dashboard. It became the showcase because the people
most likely to arrive are the whole company, not the people running the
program; the dashboard moved one click away under Program, at the same URL.
The one drawing they still share is the pipeline funnel: the home page renders
the dashboard's own component from the same counts, so the two can never
disagree — change the funnel and both pages change.

## Related

- [Program (the dashboard)](dashboard.md)
- [The record page](record.md)
- [Counting rules](../concepts/counting-rules.md)
- [Look and feel](../concepts/look-and-feel.md)
