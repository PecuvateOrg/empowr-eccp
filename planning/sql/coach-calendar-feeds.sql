-- Coach calendar subscription links (My Shifts → "Add to my calendar").
-- One secret token per coach. The token is the whole credential for a read-only
-- feed of that coach's accepted shifts, served at /api/calendar/<token>.ics.
-- Stored as is (like coach_sessions.refresh_token) so the coach can copy the
-- same link again; resetting it replaces the row's token and breaks old links.
-- Shifts themselves stay in EFN; this table holds only the link.
create table if not exists eccp.coach_calendar_feeds (
  coach_id   uuid primary key references eccp.coaches(id) on delete cascade,
  token      text not null unique check (length(token) >= 32),
  created_at timestamptz not null default now(),
  rotated_at timestamptz not null default now()
);

alter table eccp.coach_calendar_feeds enable row level security;
revoke all on eccp.coach_calendar_feeds from anon, authenticated;
-- ECCP routes use the service_role key; every new eccp table needs this grant.
grant select, insert, update, delete on eccp.coach_calendar_feeds to service_role;
