-- REVIEW ONLY: do not apply before Shaun/Pecuvate approves the schema and RLS.
-- Compliance completion deadlines are NOT certificate expiry dates.
-- Existing coaches table is the identity source; no email address is stored here.
create table if not exists eccp.coach_compliance_deadlines (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references eccp.coaches(id) on delete cascade,
  requirement text not null check (requirement in ('safeguarding','first_aid','dbs','training','qualification')),
  completion_status text not null default 'outstanding'
    check (completion_status in ('outstanding','complete','not_required')),
  completion_deadline date,
  updated_by uuid references eccp.coaches(id),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (coach_id, requirement),
  constraint outstanding_requires_deadline check (completion_status <> 'outstanding' or completion_deadline is not null)
);

create table if not exists eccp.coach_compliance_reminder_events (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references eccp.coaches(id) on delete restrict,
  requirement text not null check (requirement in ('safeguarding','first_aid','dbs','training','qualification')),
  completion_deadline date not null,
  cadence text not null check (cadence in ('manual','seven_days','one_day','overdue')),
  idempotency_key text not null unique,
  initiated_by uuid references eccp.coaches(id),
  delivery_status text not null default 'pending'
    check (delivery_status in ('pending','sent','failed','suppressed')),
  provider_message_id text,
  error_code text,
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);

create table if not exists eccp.coach_compliance_deadline_audit (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references eccp.coaches(id) on delete restrict,
  requirement text not null check (requirement in ('safeguarding','first_aid','dbs','training','qualification')),
  old_deadline date,
  new_deadline date,
  old_status text,
  new_status text,
  changed_by uuid references eccp.coaches(id),
  changed_at timestamptz not null default now()
);

-- ECCP uses a service-role-only schema. Server route handlers must enforce
-- session-cookie and permission checks; RLS alone does not protect service-role access.
alter table eccp.coach_compliance_deadlines enable row level security;
alter table eccp.coach_compliance_reminder_events enable row level security;
alter table eccp.coach_compliance_deadline_audit enable row level security;
revoke all on eccp.coach_compliance_deadlines from anon, authenticated;
revoke all on eccp.coach_compliance_reminder_events from anon, authenticated;
revoke all on eccp.coach_compliance_deadline_audit from anon, authenticated;
-- eccp has no default privileges: grant the server role read access explicitly.
-- All writes go through the SECURITY DEFINER functions in
-- compliance-set-deadline-rpc-review.sql, so service_role gets SELECT only.
grant select on eccp.coach_compliance_deadlines to service_role;
grant select on eccp.coach_compliance_reminder_events to service_role;
grant select on eccp.coach_compliance_deadline_audit to service_role;

create index if not exists coach_compliance_reminder_events_coach_idx
  on eccp.coach_compliance_reminder_events (coach_id, requirement);
create index if not exists coach_compliance_deadline_audit_coach_idx
  on eccp.coach_compliance_deadline_audit (coach_id, changed_at desc);

-- Review notes (Pecuvate, 2026-12-02, checked against the live eccp schema):
-- 1. eccp.coaches.id is uuid; admin_role is text not null ('admin','staff','coach'). FKs match.
-- 2. One deadline per coach per requirement (unique key kept). Training instances are out of scope.
-- 3. Writes go through SECURITY DEFINER functions (search_path='', EXECUTE to service_role only),
--    matching set_coaching_grade and the message_* functions. See the RPC file.
-- 4. Reminder events are recorded only; claim/retry columns must be added before sending goes live.
-- 5. No backfill: no compliance data exists in eccp. Rollback: drop the two functions, then the three
--    tables. Audit and reminder rows use ON DELETE RESTRICT so compliance history cannot be deleted
--    by removing a coach (same as coaching_grade_audit, certificates).
