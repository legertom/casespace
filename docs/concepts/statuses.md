---
title: Statuses
audience: everyone
updated: 2026-12-13
code:
  - src/lib/domain.ts
  - src/lib/ready-to-confirm.ts
  - src/components/status-controls.tsx
  - src/components/record/launch-button.tsx
  - src/components/status-badge.tsx
---

# Statuses

Every use case sits at exactly one of seven statuses. The order is the
pipeline; nothing skips ahead except by someone choosing to set it.

| # | Status | Short label | Who can move it |
|---|---|---|---|
| 1 | In Discovery | Discovery | Editors |
| 2 | Approved by Functional Leader | FL Approved | Editors |
| 3 | Under Construction | Building | Editors |
| 4 | In Testing | Testing | Editors |
| 5 | Launched | Launched | Editors |
| 6 | **Qualified** | Qualified | **Admins only** |
| 7 | **Confirmed Positive ROI** | ROI Confirmed | **Admins only** |

"Editors" means an admin or an AI Lead, on any record, or anyone else who
created, owns, or is credited as an author on it (`canMoveUseCaseStatus`).
On your own record, before it reaches Launched, the record page puts that
move on a big **Move to Launched** button at the top
([the record page](../features/record.md#status-controls)).

## The movement rules

`canSetStatus(role, from, to)` is the whole rule, and it is unit-tested:

- **Viewers never move a record.**
- Editors move records **freely among the first five statuses**, forward or
  backward. People fix mistakes, and a record that went to Testing too early
  should be able to go back.
- **Anything entering or leaving Qualified or Confirmed Positive ROI is
  admin-only.** Both record Kate's decisions, in both directions.
- **Admins are never blocked.** An admin can move any record from any status
  to any other — including straight to Confirmed Positive ROI without
  passing through Qualified (Kate's call, 2026-08-16). The 15 stays a subset
  of the 45 through the [counting rules](counting-rules.md) — every
  confirmed record counts toward the 45 — not through a required path.
- **A record is never created at a gated status.** Every door — the form,
  the wizard, the notes parser, the REST API, and MCP — can start a record
  at any of the first five statuses (`SETTABLE_STATUSES`), and only those.
  Qualified and Confirmed Positive ROI are reached exclusively through the
  transition rules above.

## The Qualified gate

Qualified is where the four documented gates get checked by a person. An
admin can **reject** instead of promoting — the record drops back to
Launched with a visible reason, so the author knows what to fix rather than
watching a record sit still.

## Confirming ROI

Promoting to Confirmed Positive ROI **requires a note** articulating the
annual ROI. That note is the artifact the end-of-year report is built from;
it is why the note is mandatory and why [Wins](../features/wins.md) is
admin-only. The [ROI evidence checklist](gates-and-roi.md) warns about gaps
at confirmation time but never blocks — the call is Kate's, from whatever
status the record stands at. Confirming also clears any standing rejection
reason: it is promotion past the gate, wherever the record stood.

### Ready to confirm

A **Qualified program record whose ROI checklist is complete** — every item
in `roiGaps()` satisfied — wears a **Ready to confirm** badge on the record
page, on its casebook row, and in the dashboard's *Needs attention* list,
and every admin gets [a bell notification](../features/notifications.md#who-hears-that-a-record-is-ready-to-confirm)
when it gets there. Nothing is left for the record's people to do; the next
move is Kate's. It is not a status — nothing stores it, it is read live from
the record (`isReadyToConfirm()` in `src/lib/ready-to-confirm.ts`) — and it
doesn't gate anything: Kate can still confirm a record without it.

Ready is the late signal. The early one is
[*scored*](../features/notifications.md#who-hears-that-an-roi-was-scored):
admins are notified as soon as a launched program record has an actual ROI
number, Qualified or not, checklist complete or not. It has no badge and is
not a status either.

## Every change is logged

Every status change writes a row to `status_changes`: who, when, from → to,
and the note. Nothing writes a status outside the transition helpers, so the
history is complete. Three features read it:

- **Movement this week** on [the dashboard](../features/dashboard.md)
- **Needs attention** flags (a record stale in its status ≥ 21 days)
- The weekly [What's New](../features/whats-new.md) post

## Related

- [Counting rules](counting-rules.md)
- [Gates and ROI](gates-and-roi.md)
- [The record page](../features/record.md)
