-- Once-per-coach "you can now become an Empowr freelancer" email (daily cron).
-- Marks when the email was sent, so each coach gets it once. Additive, nullable, no backfill:
-- coaches already "ready" in EFN get the email on the first run after it is switched on.
-- Then set ECCP_FREELANCER_READY_EMAIL_ENABLED=true. Rollback: drop the column.
alter table eccp.coaches add column if not exists freelancer_ready_emailed_at timestamptz;
