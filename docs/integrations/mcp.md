---
title: MCP server
surface: /api/mcp
audience: everyone
updated: 2026-12-04
code:
  - src/app/api/mcp/route.ts
  - src/lib/ai/proposal.ts
  - src/server/progress-report.ts
---

# MCP server

File a use case from Claude Code or Cursor, mid-build, without leaving your
editor. Streamable HTTP, at `/api/mcp`.

## Setup

Create a token on [your profile](../features/profile.md), then:

```bash
claude mcp add --transport http casespace https://<your-domain>/api/mcp --header "Authorization: Bearer csp_…"
```

## Tools

| Tool | Does |
|---|---|
| `log_use_case` | Files a use case. **Title + description suffice.** People are given as full names; the server links them to the directory. `urls` takes `{ kind, label?, url }` entries — `http(s)` only, see [URL kinds](../concepts/taxonomy.md#url-kinds) |
| `update_use_case` | Updates fields on a record you created, own, or authored. Only provided fields change |
| `list_my_use_cases` | The records that credit you |
| `get_progress` | The full scoreboard — counts, targets, in flight, pipeline, per-org and per-team splits, attention flags |

## Rules that surprise people

**A list you leave out is left alone; an empty list clears it.**
`update_use_case` changes only the fields you pass. To clear a record's
`authors`, `aiTools`, `urls`, `approaches` or `currentSteps`, pass `[]` for
it — and don't pass `[]` for one you mean to keep. Before 2026-12-02 this
tool cleared all five on every call, whatever you passed: see
[the Coach](../features/coach.md#rules-that-surprise-people), which shared
the bug.

**Status isn't settable from MCP.** `update_use_case` deliberately leaves it
alone — status changes happen in the app so the history stays complete and
the admin gates keep meaning something.

**Names, not ids.** You pass "Vamsi Chunduru", not a UUID; the server
resolves against the directory. An unmatched name is kept as an unlinked
display name rather than dropped.

**Comments are not here.** No MCP tool reads or writes them. See
[the Coach](../features/coach.md#what-the-coach-cannot-see).

**ROI is in hours, and you give the inputs, not the percentage.**
`log_use_case` and `update_use_case` take Kate's plan fields — `valueType`,
`baselineValue` with `baselinePeriod` and `baselineEstimated`,
`buildHours`, `expectedValue`, `maintenanceHoursPerYear`, `revisitOn` — and
the measurement, `postValue`. The percentage is computed from those, in the
app and on the REST shape; there is no field to write one into, and no field
for dollars. An `outcome` (days a case stays open, a same-day rate) takes
`baselineValue`, `expectedValue` and `postValue` in its own `baselineUnit`
— "days per case" — and gets no percentage at all; elapsed time is never
sent as hours. See [the REST notes](rest-api.md#roi-fields).

## Auth

Bearer token, format `csp_` + 48 hex. Rejected tokens get no session at all
(`required: true`). Every accepted call stamps `lastUsedAt` on the token, and
records created this way are stamped `source: mcp`.

Permissions follow the token owner's web role.

## Program and community

`log_use_case` stamps program membership from the **real** role of whoever
owns the token — AI Lead or admin logs a program record, anyone else at
Clever logs a community record. It is not an argument you can pass, and `view
as` does not affect it.

`list_my_use_cases` returns both, each with `inProgram`. `get_progress`
counts program records only, plus a `community.logged` total. Don't add them
together. See
[counting rules](../concepts/counting-rules.md#program-and-community).

## Related

- [REST API](rest-api.md)
- [Logging a use case](../features/logging-a-use-case.md)
