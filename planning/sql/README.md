# Phase 1 SQL: run order

We apply these with `~/projects/_config/scripts/supabase-migrate.sh empowr <file>`, which probes
each file in a rolled-back transaction, applies it and records it in the migration ledger. Back up the
`eccp` schema (`pg_dump -n eccp`) before the first one. Production is shared with Members,
EFN and Waivers, and there is no staging database: every file only adds things, and features
stay switched off in code until checked.

| Order | File | Adds |
|---|---|---|
| 1 | `../architecture/phase-1-database-migration.md` → Migration A | `coaches.admin_role` (`admin` / `staff` / `coach`) |
| 2 | `coach-details-phase1.sql` | Contact profiles, weekly availability, exceptions, `replace_coach_availability` |
| 3 | `coaching-grade.sql` | `coaches.coaching_grade`, grade audit table, `set_coaching_grade` (then set `ECCP_COACHING_GRADE_ENABLED=1`) |
| 4 | `eccp-messaging-phase1.sql` then `eccp-messaging-rpcs-staging-draft.sql` | Messaging tables (RLS on, no client grants) and RPCs. Leave `ECCP_MESSAGING_ENABLED` off |
| 5 | `eccp-service-role-grants.sql` | **Applied 2026-11-21.** Server-role access to every table added since phase 1. Any new `eccp` table needs the same grant, or the app gets `42501 permission denied` |
| 6 | `eccp-messaging-reopen-on-reply.sql` | `message_add_entry`: a coach reply reopens a resolved enquiry and moves "waiting for coach" back to in progress |
| 7 | `coach-calendar-feeds.sql` | `coach_calendar_feeds`: one private calendar link per coach (with its service_role grant). Then set `ECCP_CALENDAR_FEED_ENABLED=true` |
| 8 | `freelancer-ready-email.sql` | **Applied 2026-12-14** (ledger `20261214120000`). `coaches.freelancer_ready_emailed_at`: the once-per-coach "you can become an Empowr freelancer" email. Then set `ECCP_FREELANCER_READY_EMAIL_ENABLED=true` |

Session assignments are **not** ECCP tables. They live in EFN as `freelancer_tasks` (owner
decision 2026-11-20). ECCP shows a coach their tasks through EFN's `/api/eccp/v1`.
