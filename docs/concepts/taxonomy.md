---
title: Taxonomy — departments, approaches, ratings, links, URLs
audience: everyone
updated: 2026-12-02
code:
  - src/lib/domain.ts
  - src/db/schema.ts
---

# Taxonomy

The fixed vocabularies a record is described with. All of them live in
`src/lib/domain.ts`; adding a value means a migration on the matching
`pgEnum` too.

## Departments

Program groupings, **not** HRIS departments:

`business_operations` · `product_design` (Product / Design) · `engineering` ·
`people` · `css` · `mss` · `finance_legal` (Finance / Legal)

Department drives the suggested ELT org (`suggestEltOrg`) and the coverage
view on the dashboard.

## Approaches

How AI shows up in the workflow. A record holds **any number of these** — it
is a set, not a choice:

| Value | Label | Means |
|---|---|---|
| `prompt` | Prompt | AI does the work at runtime |
| `automation` | Automation | AI does the work at runtime |
| `agentic` | Agentic | AI does the work at runtime |
| `built` | AI-built | AI (e.g. Claude Code) *built* the tool; it doesn't run at runtime |

`built` still satisfies the "AI tool & approach identified" gate — an
AI-built tool is an AI use case. Casespace itself is AI-built *and* agentic.
None selected means nobody has said yet, not "none of the above".

## Sources

Where a record came from, recorded on creation: `form` · `wizard` · `notes` ·
`api` · `mcp`. See [logging a use case](../features/logging-a-use-case.md).

## The seven scoping-worksheet lenses

Optional ratings on a record: **Frequency** (how often it runs) · **Pain**
(how painful today) · **Data availability** · **Risk** (cost of getting it
wrong) · **Ownership clarity** · **Evaluation clarity** (is it clear how to
judge output?) · **Maintenance burden**.

## Link kinds

How one workflow relates to another. A link is stored once, on the record it
was made from, and shows on both records — the far end reads the inverse:

| Kind | Near end says | Far end says |
|---|---|---|
| `builds_on` | Builds on | Built on by |
| `duplicates` | Duplicates | Duplicated by |
| `relates_to` | Relates to | Relates to (symmetric) |

See [linked workflows](../features/linked-workflows.md). **Link kinds are
not URL kinds** — a link joins two records; a URL points out of Casespace at
the thing itself.

## URL kinds

What a URL attached to a record points at. A record carries as many as it
has, in the order they were entered:

| Kind | Points at |
|---|---|
| `live` | The working tool, where someone can use it |
| `github` | The repository |
| `claude` | A Claude artifact, project, or skill |
| `other` | Anything else — carries a free label, e.g. "Runbook" |

Every kind may also carry a label; `other` is the only one that needs it,
since the other three name themselves.

Only `http://` and `https://` are stored — see
[the record page](../features/record.md#rules-that-surprise-people) for why
that is a security rule rather than a formatting preference.

## ROI vocabularies

- `successMet`: `yes` · `no` · `not_yet`
- `roiStatus`: `not_yet_measurable` · `in_progress` · `complete`

## Notification kinds

`comment` · `reply` · `mention` · `link` · `new_use_case` ·
`ready_to_confirm` · `roi_scored` — most specific wins among the comment
kinds, and `ready_to_confirm` outranks `roi_scored` for the same record.
`new_use_case`, `ready_to_confirm` and `roi_scored` go to admins only. See
[notifications](../features/notifications.md).

## Audited fields

`in_program` · `owner` · `authors` · `elt_org` · `gate_named` · `gate_tool` ·
`gate_adoption` · `gate_owner` · `roi` — the record fields whose changes get
a line in [Activity](../features/record.md). `roi` is the actual ROI
measurement as a whole, not one entry per ROI field.

## Related

- [Gates and ROI](gates-and-roi.md)
- [People, roster, and ELT](people-and-elt.md)
