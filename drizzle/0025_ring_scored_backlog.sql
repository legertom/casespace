-- Data only; no schema change.
--
-- The roi_scored bell (0023) rings on the write that puts an actual ROI
-- number on a launched program record, or changes one. A record that already
-- had its number when the bell shipped never made that write, so it never
-- rang, and stays silent until someone next edits its numbers. On
-- 2026-12-02 production held three: Qualified, scored, a checklist tick or
-- two short of ready, and on no admin's bell.
--
-- This rings once for every record in that state: scored right now, as
-- isScored() in src/lib/roi-scored.ts defines it, and with no ROI
-- notification of either kind. One unread row per admin. A record that 0024
-- already rang as ready is left alone, which keeps the rule that an admin
-- holds at most one ROI row per record.
--
-- The actor is whoever logged the record, for the same reason as in 0024:
-- notifications.actor_id is NOT NULL, and nothing recorded who entered the
-- numbers before the trail started keeping ROI changes. An admin who logged
-- the record is not told about it.
--
-- Re-running it changes nothing: after the first run each record has its
-- rows. An empty database has no records, so it inserts nothing there.
--
-- This uses the 'roi_scored' value that 0023 adds, so the two cannot share a
-- transaction: Postgres will not let a new enum value be used before it is
-- committed. Production had 0023 committed before this was written. A
-- database built from nothing must use `pnpm db:migrate:steps`, as it already
-- had to for 0013 and 0016.
INSERT INTO "notifications" ("user_id", "kind", "use_case_id", "actor_id")
SELECT u."id", 'roi_scored'::"notification_kind", uc."id", uc."created_by_id"
FROM "use_cases" AS uc
JOIN "users" AS u
	ON u."role" = 'admin'
	AND u."id" <> uc."created_by_id"
WHERE uc."deleted_at" IS NULL
	AND uc."in_program"
	AND uc."status" IN ('launched', 'qualified')
	AND uc."post_value" IS NOT NULL
	AND NOT EXISTS (
		SELECT 1 FROM "notifications" AS n
		WHERE n."use_case_id" = uc."id"
			AND n."kind" IN ('ready_to_confirm', 'roi_scored')
	);
