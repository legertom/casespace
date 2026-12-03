-- Data only; no schema change.
--
-- The ready-to-confirm bell (0021) rings on the write that *makes* a record
-- ready. A record that was already ready when the bell shipped never made
-- that write, so it never rang — and later saves of a record that is "still
-- ready" ring nothing by design. On 2026-12-02 production held one such
-- record, "Referral Program Automation": Qualified, checklist complete,
-- badge showing, on the dashboard's list, and on no admin's bell.
--
-- This rings once for every record in that state: ready right now, and with
-- no ready notification at all. One unread row per admin. The conditions are
-- isReadyToConfirm() and roiGaps() from src/lib, restated in SQL — a blank
-- there is a string with no non-whitespace character, hence `~ '\S'`.
--
-- The actor is whoever logged the record: notifications.actor_id is NOT NULL,
-- and nothing recorded who completed the checklist before the trail started
-- keeping ROI changes. For the one record this is known to touch, they are
-- the same person. An admin who logged the record is not told about it,
-- matching "never the recipient".
--
-- Re-running it changes nothing: after the first run the record has its
-- rows, and a record that has since been confirmed is no longer ready. An
-- empty database has no records, so this inserts nothing there.
--
-- Uses only 'ready_to_confirm', never the 'roi_scored' value 0023 adds:
-- `drizzle-kit migrate` applies pending migrations in one transaction, and
-- Postgres will not let a new enum value be used before it is committed.
INSERT INTO "notifications" ("user_id", "kind", "use_case_id", "actor_id")
SELECT u."id", 'ready_to_confirm'::"notification_kind", uc."id", uc."created_by_id"
FROM "use_cases" AS uc
JOIN "users" AS u
	ON u."role" = 'admin'
	AND u."id" <> uc."created_by_id"
WHERE uc."deleted_at" IS NULL
	AND uc."in_program"
	AND uc."status" = 'qualified'
	AND uc."success_criterion" ~ '\S'
	AND uc."success_criterion_met" = 'yes'
	AND uc."baseline_metric" ~ '\S'
	AND uc."baseline_value" IS NOT NULL
	AND uc."post_value" IS NOT NULL
	AND uc."measurement_method" ~ '\S'
	AND uc."net_impact_statement" ~ '\S'
	AND uc."is_positive" IS TRUE
	AND uc."roi_status" = 'complete'
	AND NOT EXISTS (
		SELECT 1 FROM "notifications" AS n
		WHERE n."use_case_id" = uc."id"
			AND n."kind" = 'ready_to_confirm'
	);
