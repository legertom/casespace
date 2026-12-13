---
title: The record page
surface:
  - /use-cases/[id]
  - /use-cases/[id]/edit
audience: everyone
updated: 2026-12-13
code:
  - src/components/record/record-impact.tsx
  - src/components/record/feature-toggle.tsx
  - src/lib/showcase.ts
  - src/app/(app)/use-cases/[id]/page.tsx
  - src/app/(app)/use-cases/[id]/edit/page.tsx
  - src/components/record/record-header.tsx
  - src/components/coachmark.tsx
  - src/components/record/record-about.tsx
  - src/components/record/record-worksheet.tsx
  - src/components/record/record-roi.tsx
  - src/components/record/roi-readout.tsx
  - src/components/record/outcome-readout.tsx
  - src/components/record/record-activity.tsx
  - src/lib/activity.ts
  - src/components/record/record-credit.tsx
  - src/components/record/record-gates.tsx
  - src/components/record/inline-field.tsx
  - src/components/record/record-urls.tsx
  - src/components/record/edit-urls.tsx
  - src/components/use-case-url-rows.tsx
  - src/lib/use-case-urls.ts
  - src/components/record/gate-toggle.tsx
  - src/components/status-controls.tsx
  - src/components/record/launch-button.tsx
  - src/components/record/action-band.tsx
  - src/lib/permissions.ts
  - src/components/use-case-form.tsx
  - src/components/status-badge.tsx
  - src/lib/ready-to-confirm.ts
  - src/lib/roi-scored.ts
  - src/lib/field-audit.ts
---

# The record page

One use case, everything known about it. Open to everyone; editable by
whoever owns it.

## What's on it

- **Title, description, owner, authors, team, department, AI tools,
  approaches** — approaches are a set, so a record can be both Agentic and
  AI-built.
- **The next step, as a band with one big button**, at the top of your own
  records: **Move to Launched** until the record is launched, then **Score
  the ROI with the Coach** while it is Launched or Qualified with no ROI
  worked out.
- **Status** with its controls, and a **Ready to confirm** badge beside it
  once a Qualified program record's ROI checklist is complete — the next
  move is Kate's ([Statuses](../concepts/statuses.md#ready-to-confirm)).
- **The four documented gates**, as toggles.
- **The ROI panel**, as
  [Kate's three steps](../concepts/gates-and-roi.md#kates-method-in-hours):
  the plan (kind of value, success criterion, the baseline with its period
  and whether it was measured or estimated, the method), expected ROI at
  launch (**build effort** — a
  [self-reported estimate](../concepts/gates-and-roi.md#build-hours) —
  the expected after-value, maintenance, the revisit date), and actual ROI
  on the revisit date (the post-value, net impact, criterion met,
  positive/negative). All three steps are always shown and every field is
  inline-editable; the step matching the record's stage opens first. For a
  time-saved case the expected and actual figures are worked out in hours
  beside the inputs; for an outcome, the change in its own unit (*5.5 → 2
  days per case*), with no ROI percentage. A time-saved measure that reads
  like elapsed time gets a note suggesting Outcome. The header offers one Coach door for ROI, labelled by
  what the record still needs (`roiCoachAction()` in `src/lib/roi.ts`):
  **Score the ROI with the Coach** while the checklist is incomplete — the
  Coach walks you through Kate's method from wherever the record stands and
  proposes the update — and **Review the ROI for confirmation** once it is
  complete, which produces the Kate-ready packet. Editors only; a confirmed
  record offers neither.
- **Where to find it** — links to the thing itself: the live tool, the
  GitHub repo, a Claude artifact/project/skill, or anything else with a label
  you write. As many as the workflow has. Not to be confused with
  [linked workflows](linked-workflows.md), which relate two *records*.
- **The seven scoping-worksheet ratings**.
- **[Linked workflows](linked-workflows.md)**.
- **Activity** — the record's story in one stream: every status change,
  every change to a field that moves the numbers or the credit (program
  membership, owner, authors, ELT allocation, the four documented gates,
  and the actual ROI measurement), and every [comment](comments.md),
  interleaved oldest-first, with the
  comment box at the bottom where the story ends. Status and field events
  stay compact one-liners; comments keep their cards and their threading.
  Ordinary worksheet edits are deliberately not logged — a trail drowning in
  text edits is a trail nobody reads. History notes show with their
  entries — except the annual-ROI confirmation note, which only admins see
  here, for [the same reason Wins is gated](wins.md): it may carry dollar
  figures.

## Editing where you read

Fields are editable in place — you change a record on the page where you read
it, without a round trip through a separate form. `/use-cases/[id]/edit`
still exists for editing everything at once.

**Tooltips and hints** sit on every field whose name isn't self-explanatory.
The vocabulary here is program jargon; the record page explains it rather
than assuming.

## Rules that surprise people

**The big Score the ROI band means "no number yet", not "not ready".** It
shows on your own Launched or Qualified record until the actual result can
be worked out: hours a year for time saved (baseline, period, after-value
and build hours all in), a before → after for an outcome, a measured
after-value for revenue (`roiWorkedOut`, `offersRoiButton`). A record with
its number but an open checklist item, say a success criterion not yet
ticked, keeps the ordinary Score button instead: the band is for records
nobody has measured, and the checklist under the ROI panel says what is
left on the others. While either band shows, the small buttons beside the
title drop their hint bubbles, which would otherwise sit on top of it.

**The big Launched button shows only on your own records.** AI Leads may
move any record through the first five statuses — most records were typed
in by an admin on a lead's behalf — and the sidebar control still lets
them. But the band at the top, with its **Move to Launched** button, appears
only on a record you created, own, or are credited on, and only before it
reaches Launched (`offersLaunchButton`). A button that size on every record
would invite launching somebody else's workflow by accident. It asks once
("Yes, it's launched") before it moves anything, and the move goes through
the same server action as the dropdown, so it is logged the same way.

**A confirmed record opens on its impact.** Under the title, a confirmed
record shows a band: hours given back a year, the before → after, and how
long the build took to pay back, plus its net-impact sentence. Every figure
comes from the same structured fields the Success & ROI section shows in
full, so the band and the section can never disagree. A record without a
measured after-value shows no hours there.

**A net-impact sentence with a dollar figure is withheld from open view.**
Dollars stay off open pages. If the sentence mentions one, anyone who can't
edit the record sees "withheld here" in its place — removed on the server,
so the figure never reaches their browser — and the impact band leaves it
out for everyone. People who can edit the record still see it, with a note
asking them to reword it in hours; once they do, everyone sees it. Kate's
annual-ROI note is unaffected: it was always admin-only and stays on
[Wins](wins.md).

**Feature on the home page is an admin switch, beside Counts toward the
program.** It adds the record to the [home page](home.md) spotlight, after
the ones already there; unticking removes it. It changes nothing about the
record itself.

**Scoring a record leaves a line in Activity; rewording it does not.** When
the actual ROI arrives, changes, or is removed, Activity gets one line with
the measurement as the page shows it — "*ROI scored: 20% in year one ·
payback about 10 months · 96 hours saved a year*", or "*ROI re-scored: …
(was …)*". It is one line for the measurement, not one per ROI field, and
it is written only when that line would read differently: entering a
baseline before there is an actual, or editing the net-impact sentence,
adds nothing. Until 2026-12-02 scoring left no trace here at all, which is
why nobody could say when a record's numbers went in. The same save
[notifies the admins](notifications.md#who-hears-that-an-roi-was-scored)
when the record is launched and in the program.

**A record with an actual number opens on it.** Success & ROI unfolds the
step that matches the record's stage, but once an actual after-value exists
it opens *On the revisit date — actual ROI*, whatever the status or the
revisit date say. At Launched the measurement used to sit folded shut
under the expected-ROI step.

**Ready to confirm shows to everyone, not just admins.** It is the next
decision of Kate's, but it is read from the status and ROI checklist this
page already shows everyone, so hiding it would hide nothing — and it tells
the people on the record that their part is done and the ball is in Kate's
court. It is a statement of whose turn it is, not a prize. It appears
exactly when *Review the ROI for confirmation* replaces *Score the ROI with
the Coach* on a Qualified record, and a test holds the two together. On a
ready record the ROI panel says only that it is waiting on Kate — she
already has it on her bell and her dashboard.

**The ROI panel asks for an @mention only where no bell rings.** A launched
program record with an actual number says the admins are notified whenever
the numbers go in or change, so there is no need to chase. It is worded as
what happens rather than "Kate was told", because a record scored before
2 December 2026 never rang. *Tell Kate: @mention her* is left for the
records the scored bell does not cover: community records, and ones not yet
launched.

**Ready to confirm is not a precondition.** Kate can confirm a record
without the badge — the checklist warns, never blocks. And a Qualified
record an admin took out of the program never shows it: the 15 counts only
program records, so it isn't waiting on anyone.

**Your own unscored record nudges you, once per record.** When you own,
authored, or logged a record whose ROI checklist is incomplete, *Score the
ROI with the Coach* carries a coachmark — *Not scored yet. The Coach walks
you through Kate's three steps…* — until you dismiss it or take it. It is
per record, so each of your records asks once, and it is only for your own:
an admin can edit every record and would otherwise meet it on all of them.
While it shows, the Discovery hint below steps aside.

**The hint under "Work this problem with Coach" only appears once.** People
were walking past that button, so it carries a coachmark — *Feeling stuck? Try
this button* — until you either dismiss it or take it. Which hints you have
seen is kept in your browser, not on the server: it is not program data, it
does not belong in the casebook, and the worst that happens when you switch
laptops is that you see a good hint twice.

**Links are edited as a set, not in place.** Every other field on this page
is click-to-edit; "Where to find it" opens a small editor with a Save button
instead. The in-place editor holds one value per field, and a list of links
is neither — it needs add, remove, and reorder. Linked workflows work the
same way, for the same reason.

**A link must start with `http://` or `https://`.** Anything else is refused
at save. These render as clickable anchors, so a `javascript:` or `data:`
URL would be a way to attack anyone reading the record — and every signed-in
person can read every record. The page checks a second time when it draws
each link, so a row written before the check existed still can't become a
dangerous one.

**Localhost and single-word hostnames are refused too.** `http://localhost:3000`
is useless to everyone except the person who pasted it.

**Editing everything at once can no longer blank a field you didn't touch.**
`/use-cases/[id]/edit` submits every field it holds, so any field the page
forgot to load first would save as empty. Build effort was lost this way on
every full-form edit until 2026-08-20. The form's starting values are now
derived from the record rather than hand-listed, and a test fails if a new
field is ever left out.

## Status controls

Who can move what is [the status rules](../concepts/statuses.md). The
controls only show the moves you can actually make — an AI Lead never sees a
Qualified button that would fail server-side.

The common move has its own button: on your own record, before it is
launched, a band at the top of the page offers **Move to Launched** (see
the rule above). The sidebar's **Move it forward** menu stays for every
other move — back a step, an in-between status, and Kate's two gates.

Admins get two extra controls: **Qualify** (and reject, which drops the
record back to Launched with a visible reason) and **Confirm Positive ROI**,
which requires a note articulating the annual ROI. Confirming with an
incomplete ROI panel shows the gaps and proceeds anyway.

## Who can do what

| | Viewer | AI Lead | Admin |
|---|---|---|---|
| Read everything | ✅ | ✅ | ✅ |
| Comment | ✅ | ✅ | ✅ |
| Edit fields, toggle gates | — | own | any |
| Move status (first five) | — | any record | any |
| Link / unlink | — | any record | any |
| Qualify / reject / confirm ROI | — | — | ✅ |
| Delete | — | own | any |

"Own" means creator, named owner, or credited author.

## Program membership

Admins see a **Program** card in the aside with one checkbox: *Counts toward
the program*. Ticking it adds a community record to the 45 and the 15;
unticking removes a record from every number on the dashboard. Nobody else
sees the card, and the check is enforced server-side.

Moving a record to Qualified or Confirmed Positive ROI ticks it on its own —
that promotion *is* an admin saying the record counts.

Admins reach for this on their own records too: membership is stamped at
creation from the record's owner (an unowned record follows its logger), so
a workflow you log as your own starts as a community record and you tick the
box if you mean it to count.

**Every membership change lands in the Activity stream.** The toggle writes
a field-change entry — "Added to the program", with who and when — and so
does the silent admission when a promotion past the Qualified gate takes a
community record on. It lives beside the status log, not in it: a membership
row in the status-change table would corrupt Movement and the weekly post,
which read that table as promotions and regressions.

## Related

- [Statuses](../concepts/statuses.md)
- [Gates and ROI](../concepts/gates-and-roi.md)
- [Comments](comments.md)
