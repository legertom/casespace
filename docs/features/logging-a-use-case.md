---
title: Logging a use case — the three doors
surface:
  - /use-cases/new
  - /use-cases/new/form
  - /use-cases/new/review
  - /use-cases/from-notes
audience: everyone
updated: 2026-12-04
code:
  - src/app/(app)/use-cases/new/page.tsx
  - src/app/(app)/use-cases/new/form/page.tsx
  - src/app/(app)/use-cases/new/review/page.tsx
  - src/app/(app)/use-cases/from-notes/page.tsx
  - src/components/coach/notes-door.tsx
  - src/components/use-case-prefill.tsx
  - src/components/use-case-form.tsx
  - src/components/use-case-url-rows.tsx
  - src/components/record/roi-readout.tsx
  - src/lib/roi.ts
  - src/lib/roi-worksheet.ts
  - src/server/actions-ai.ts
  - src/lib/ai/coach-prompt.ts
---

# Logging a use case

Every use case is **one record**, reachable three ways. `/use-cases/new` is a
chooser — three clear doors, not a form with subtext.

## The three doors

### 1. Walk me through it

The Coach's guided wizard (`/coach?intent=wizard`). A conversation that asks
what it needs and builds a proposal. Good when you're not sure what the
program wants.

The wizard asks for **what the form asks for**, one question at a time: the
workflow and its steps, team and people, which tools and which approaches,
where to find it, build effort, the seven ratings, the success criterion and
whether it's met, ROI and the net impact, adoption evidence, and where the
record stands today. Anything you don't know is skipped rather than guessed.
The proposal card then **shows what it captured** before you click Log it —
so a field it got wrong is one you can see and correct rather than discover
later.

It finishes on **the four documented gates**: it reads back which ones it
believes the record meets and what each is based on, and asks you to confirm
before ticking. It sets only what you confirm — never a gate you didn't
answer, and never one on its own judgement. The card lists all four either
way. This is deliberate: the gates decide what counts toward the 45, and an
admin reading a record months later cannot tell a confirmed tick from a
guessed one, so a missing tick is far cheaper than a wrong one.

Once you have logged it — or decided not to — it may offer one to three free
[course suggestions](course-suggestions.md) that fit the workflow you just
described. Often it offers none, which is the right answer more of the time
than not.

### 2. Start from notes

`/use-cases/from-notes`. Paste anything — a Slack thread, a doc, meeting
notes. The parser (Haiku) pre-fills **only what it can defend** and flags the
gaps rather than guessing. Good when the thinking already happened somewhere
else.

That includes the [ROI training module](https://roi-wksp.vercel.app)'s
*Copy for CaseSpace* text. Its worksheet emits a fixed, labelled format, and
a fixed format deserves a parser, not a model: `src/lib/roi-worksheet.ts`
reads those lines exactly — value type, the baseline with its period, the
expected after-value, build and maintenance hours, the revisit date, the
measurement method — keeps the hours, and drops the dollar amounts the
module prints, before the model sees anything. What it finds wins over what
the model guesses; the prose lines are left to the model. The module's own
computed ROI line is ignored: Casespace recomputes from the inputs. The
module only knows Productivity and Revenue, so a Productivity entry whose
baseline isn't in hours ("5.5 days/case") arrives with no value type rather
than as time saved — those days are not hours, and you choose.

### 3. Just the form

`/use-cases/new/form`. No AI involved. Good when you already know the answers.

## They all converge

All three land on the same **review-before-save** screen
(`/use-cases/new/review`). Nothing is written until a person clicks save.

The record's `source` is stamped with the door it came through — `wizard`,
`notes`, or `form` (and `api` / `mcp` for records filed from outside the web
app).

## Sparse is safe

**Title and description are enough.** Everything else defaults to the
emptiest honest value and can be filled in later, on the record page. A
half-filled record that exists beats a perfect record that doesn't.

## The form asks where it stands first

*Where does it stand?* is the first question on the form, because the
answer decides how much of the rest applies right now: an idea in discovery
has no ROI to measure yet, and a launched workflow is exactly the point.
Qualified and Confirmed Positive ROI are never offered — they are Kate's
decisions, made later on the record page. On the edit form the status is a
read-only line pointing at the record page, where every change is logged.

## Success & ROI follows Kate's three steps

The section is laid out as
[Kate's method](../concepts/gates-and-roi.md#kates-method-in-hours):
**1 · Before you build** (what kind of value — time saved, an outcome, or
revenue — how you'll know, the baseline
with its period and whether you measured or estimated it, how you'll
measure), **2 · At launch** (hours spent building, the expected after-value,
maintenance, the revisit date), **3 · On the revisit date** (the actual
after-value, the net-impact sentence, whether the criterion was met and the
outcome is positive). The step that matches the status opens first; the
other two are a click away, and every field is optional.

For a time-saved case the form works the ROI out as you type — year one,
payback, year two — in hours, never dollars, and *Use the numbers* drafts a
net-impact sentence from them for you to edit. Time saved means hands-on
hours people spend; if what improves is how long something takes end to
end — days a case stays open — pick **Outcome**, give it a unit like "days
per case", and the form shows the change instead of an ROI (a time-saved
measure that sounds like elapsed time gets a nudge to switch). The *hours spent building*
question is a rough estimate and
[never gates anything](../concepts/gates-and-roi.md#build-hours). Everything
here can also be added later, inline on the record's ROI panel.

The same goes for **Where to find it** — links to the live tool, the repo, or
a Claude artifact/project/skill. Add as many as the workflow has, or none;
they can be added on the record page whenever the thing actually exists.
Links must start with `http://` or `https://`.

The [gap flags](../concepts/gates-and-roi.md#gap-flags-on-drafts) tell you
what's missing. They are prompts, not validation — nothing blocks a save.

## The AI never writes

The Coach and the notes parser emit **proposals**. Their tools have no
execute path; the only writes are the buttons a person clicks. This is a
structural property, not a policy — see [the Coach](coach.md).

## Who can do what

AI Leads and admins. Viewers cannot create records (`canCreateUseCase`).

## Who can log one

**Anyone with a `clever.com` address.** You do not need to be an AI Lead.

If the record's **owner** is not on the [AI Leads roster](roster.md) — and,
when you name no owner, you aren't either — what you log is a **community**
record. It is a full record — same worksheet, same ROI section, same
casebook — and it is yours to edit and to move through the first five
statuses. It just does not count toward the program's 45 and 15, and it
carries a "Community" badge saying so.

If you think it should count, ask your team's AI Lead or an admin. An admin
can add it to the program on the record itself. **Do not log it again** — a
second copy does not make it count, it just makes two records.

## Related

- [The Coach](coach.md)
- [Course suggestions](course-suggestions.md)
- [The record page](record.md)
- [MCP](../integrations/mcp.md) and [REST](../integrations/rest-api.md) — the other two doors
