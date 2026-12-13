---
title: Program snapshot
surface: /snapshot
audience: everyone
updated: 2026-12-13
code:
  - src/app/(app)/snapshot/page.tsx
  - src/lib/snapshot.ts
  - src/server/snapshot-queries.ts
  - src/server/showcase-queries.ts
  - src/server/app-origin.ts
  - src/components/snapshot/copy-snapshot.tsx
  - src/components/program/program-nav.tsx
  - src/components/ui/primary-nav.tsx
---

# Program snapshot

Every number the program has right now, on one page, and the same thing as
one block of text to copy. It is the **Snapshot** tab of Program in the
header, beside [Overview](dashboard.md), [Goals](goals.md) and
[Pipeline drawings](graphs.md).

It exists for the moments the numbers leave CaseSpace: a slide deck for an
all-hands, a status doc, an update to leadership, or an AI assistant that
can't sign in and look for itself. One click on **Copy it all as text** gives
you everything below as plain Markdown, ready to paste.

## What's on it

- **When it was taken.** The time, in Eastern, at the top of the page and of
  the copied text.
- **The headline numbers.** Documented (of 45), confirmed positive ROI (of
  15), hours a year given back, and the people behind the work, across how
  many departments, with how many AI Leads. The same arithmetic as
  [Home](home.md).
- **Waiting on Kate.** Records ready to confirm; records with their numbers
  in and a checklist item or two still open; and records measured at a status
  before Launched, which can't count until they move. With one line of
  arithmetic: what the confirmed count and the hours would be if every ready
  record were confirmed.
- **Every confirmed win**, newest first: who built it, hours a year, the
  before → after, and when it was confirmed.
- **Qualified, ROI on the way**: each with what is still open on its ROI
  checklist.
- **The text the button copies**, to read before you paste it.

The copied text carries more than the page shows: every record's
description, success criterion and measurement state, the admin's featured
workflows with their people, the pipeline stage by stage, documented
workflows by department, every AI Lead with their department and teams, and
everyone credited. Every record comes with its link, so whoever reads the
text can cite it.

## Who can do what

Everyone signed in sees the whole page and can copy it. There is nothing to
edit here.

## Rules that surprise people

**It is a moment, and says so.** AI Leads are adding measurements and Kate
is confirming results every day, so the copied text opens with the time it
was taken and a line telling its reader to take a fresh one before using a
number. Nothing is cached: every visit and every copy is built from the
casebook as it stands.

**The numbers are the home page's, by construction.** The 45 and the 15, the
hours, the people and the departments all come from the same functions
[Home](home.md) uses, and the hours still count only confirmed, time-saving
workflows from their measured numbers. The two pages can't tell different
stories.

**"Waiting on Kate" includes records with a box still unticked.** Kate can
confirm a record whose ROI checklist still lists something: it warns her,
and never blocks her (see [gates and ROI evidence](../concepts/gates-and-roi.md)).
So a record with its numbers in is shown as waiting on her even when it
isn't badged ready.

**"If Kate confirmed every ready record" is arithmetic, not a forecast.** It
adds the ready records to today's count and hours, and says nothing about
what she will decide.

**Money never travels with it.** The snapshot never reads the annual-ROI
note, and a net-impact sentence that mentions money is left out of the copied
text, with a line saying so. Open the record to read it.

**Photo links ask for a bigger picture.** A Google profile photo is served at
whatever size its address names; the copied text asks for one big enough for
a slide. Someone who has never signed in to CaseSpace has no photo here.

**It ranks nothing.** Confirmed wins run newest first; people and AI Leads
are alphabetical; departments keep their usual order. It is the program's
no-gamification rule, applied to a page made of numbers.

## Related

- [Home — the showcase](home.md)
- [Program (the dashboard)](dashboard.md)
- [Counting rules](../concepts/counting-rules.md)
- [Gates and ROI evidence](../concepts/gates-and-roi.md)
