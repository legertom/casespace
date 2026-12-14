---
title: Deleting a use case, and the trash
surface: /trash
audience: everyone
updated: 2026-12-14
code:
  - src/app/(app)/trash/page.tsx
  - src/components/trash/restore-button.tsx
  - src/components/delete-use-case.tsx
  - src/lib/trash.ts
  - src/lib/permissions.ts
  - src/lib/field-audit.ts
  - src/server/use-case-service.ts
  - src/server/use-case-queries.ts
  - src/server/actions.ts
  - drizzle/0027_trash.sql
---

# Deleting a use case, and the trash

A use case logged by mistake, twice, or as a test can be deleted from its
record page. Deleting moves it to the **trash**, which only admins see, so
anything deleted by accident can be put back.

## Who can do what

| Role | Can |
|---|---|
| Viewer | Neither delete nor see the trash |
| Employee, AI Lead | Delete their own records: ones they logged, own, or are credited on |
| Admin | Delete any record; open `/trash`; restore |

"Own" is the same "own" that decides who can edit a record
(`canDeleteUseCase` asks `canEditUseCase`). AI Leads can move *any* record
through the pipeline, but they can delete only their own.

## How to delete

1. Open the record and scroll to the very bottom, past Activity and the
   comments.
2. Click the red **Delete use case** button.
3. Type `delete` in the box. The red button below it stays off until you do.
4. Click **Delete this use case**. You land back on the casebook.

The record leaves the casebook, the dashboard, the home page, every count,
search, the Coach, the MCP server and the REST API straight away. Its links
to other records and its notifications go quiet with it.

## How to restore (admins)

**Trash** is in the admin menu, under your name. It lists every deleted
record, newest first, with who deleted it and when, its status, whether it
counted toward the program, and its owner. **Restore** puts it back exactly
as it was (status, credit, links, comments, program membership) and opens
it.

## Rules that surprise people

- **Deleting is never permanent, and nothing empties the trash.** There is
  no "delete forever" button and no 30-day purge. A trashed record is a row
  with `deleted_at` set; the daily [backup](../operations/backup.md) still
  carries it. The same reason saved backups are never pruned applies: a job
  that deletes old things is a job that can delete the one you needed.
- **The typed word is checked on the server too.** It isn't only the button
  that wants `delete`. The server action refuses without it
  (`isDeleteConfirmed`), so a double-click or a script can't skip it. Case
  and stray spaces don't matter; any other word does.
- **The button is red on purpose, and it is the only red in CaseSpace.**
  The palette has no alarm red: numbers and statuses never go red or green
  (see [look and feel](../concepts/look-and-feel.md)). The `danger` token
  exists for this one panel.
- **The trash is admin-only to read, not just to restore.** Every other page
  is open to everyone signed in; this is the fourth read exception
  (`canViewTrash`, see
  [roles and permissions](../concepts/roles-and-permissions.md)). Somebody
  took the record out on purpose. Listing it to everyone would undo the
  delete for every purpose except the counts.
- **Deleting and restoring show in the record's Activity.** Both write a
  `trashed` audit row ("Moved to the trash", "Restored from the trash") with
  who and when, and that row is where the trash page gets "Deleted by". So a
  restored record's Activity shows it was once deleted, and by whom. Records
  deleted before 2026-12-14 have no row, so their trash entry gives the date
  without a name.
- **A trashed record's address is a 404, for admins too.** The record page
  reads only live records. To look at one, restore it. If it should stay
  gone, delete it again.

## Related

- [The record page](record.md)
- [Roles and permissions](../concepts/roles-and-permissions.md)
- [Backup and restore](../operations/backup.md)
