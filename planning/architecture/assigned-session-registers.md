# Assigned-session participant registers

## Scope and current delivery state

Owner-approved scope: any coach assigned to a specific session, including cover, can open that session's participant register from My Shifts without another Members login. This applies to weekly classes, courses, camps, events and all private-booking types. Coach `I'm Here` check-in, team check-in and payment hours remain separate.

Reuse Members' existing register components, booking/payment flow, waiver checks, safety information and attendance writes. Keep one named register and one attendance record. Do not copy participants or bookings to ECCP, create another authentication account per coach, or introduce a new database/project. Where a school or external organiser maintains the named register, record expected and actual headcounts instead; expected can be set for a term, actual is recorded for each date. Zero attendance is a real record, distinct from an unrecorded date. Term totals count visits, not unique children.

**This change prepares the ECCP client only. It is not a working end-to-end connection.** `ECCP_REGISTERS_ENABLED` defaults off and must stay off until the EFN dashboard and Members implement the contract below and the end-to-end acceptance checks pass. The EFN dashboard is a separate maintainer-owned backend, not the public `empowr-efn` hub. Its current endpoints do not provide this register contract. Do not invent a register mapping from a title, venue or time, or substitute a general admin link.

## Ownership

| System | Responsibility |
| --- | --- |
| Members | Named register, participant information, waivers, booking capacity/prices, door payments, saved participant check-ins |
| EFN dashboard | Authoritative live coach assignment, session-to-Members source mapping, headcounts for manually scheduled sessions, expected counts for a term and count audit history |
| ECCP | Session button, server-side identity forwarding, count entry, expected-count settings, handoff to the existing Members register |

No database has been added by this client change. EFN's count records and single-use handoff state need persistence in its existing backend; the maintainer must supply that implementation. Members may need scoped access/audit changes in its existing database. This does not require a new Supabase project, but should not be represented as a guarantee that no database work is necessary.

## Required EFN API additions

All paths below are under `/api/eccp/v1`, use the existing distinct server-to-server coach/staff credentials and identity headers, and return `Cache-Control: no-store`. Identity comes only from the signed-in ECCP session, never a submitted coachId. Recheck current assignment/acceptance, withdrawn/replaced cover and session cancellation on **every** read, save and handoff. All accepted operational roles may open their own assigned session; never grant all registers because a coach has a particular role. Training places, pending/declined/withdrawn assignments and cancelled sessions must refuse access.

### GET /shifts/:taskId/register

Return `{ schemaVersion: 1, register }`. This is an assignment task ID, not a freely selected Members source ID. For a Members-sourced session:

```json
{"schemaVersion":1,"register":{"mode":"members","title":"Example session","startsAt":"2026-12-02T17:00:00Z","endsAt":"2026-12-02T18:00:00Z"}}
```

For a session explicitly configured to use an external named register:

```json
{"schemaVersion":1,"register":{"mode":"count","title":"Example school club","startsAt":"2026-12-02T15:30:00Z","endsAt":"2026-12-02T16:30:00Z","expected":20,"actual":null,"revision":0,"canEdit":true,"term":{"label":"Example term","recordedSessions":2,"totalSessions":10,"actualTotal":37}}}
```

`expected` and `actual` are nullable nonnegative integers (maximum 100000). `revision` is a nonnegative safe integer. `term` must be explicitly null for one-off work. Counts above expected are valid; expected is a planning number, not a capacity rule. A missing Members mapping is an unavailable register, never a reason to change to count mode. Every register date is scoped to the assignment's exact session date. Return `canEdit` from the backend's attendance policy; the client never derives write permission from this field alone.

### POST /shifts/:taskId/register/count

Input `{ actual: 17, revision: 0 }`. Atomically compare-and-swap the session record and return the complete updated count register in the GET envelope. A stale revision returns HTTP 409 `attendance_conflict`. Preserve initial versus corrected counts and the actual coach/time in audit history. Multiple assigned coaches write the same session record, not individual counts to be summed. Repeated zero must remain distinguishable from no record. Reject this endpoint for Members-mode sessions. Apply server-side bounds and edit-window rules regardless of the client.

Term summaries include recorded zeroes, omit unrecorded actuals from totals, and never treat unrecorded dates as zero. Exclude cancelled dates from the term's session denominator. No automatic changes to Members registers or paid coach hours follow a count save.

### POST /staff/sessions/:sessionId/attendance-count

Input `{ expected: 20, scope: "date" | "series", revision: 0 }`; `expected: null` explicitly clears an unknown planning number. Only authenticated staff/admins may set expected attendance. Authorize this again in EFN. Reject Members-owned sessions. The session response from `/staff/sessions` must include `attendance: { mode: "count", expected, actual, revision }` for count-enabled sessions; omit it for other sessions. Return HTTP 200 `{ ok: true }` after success; ECCP refreshes the authoritative board. An atomic revision check applies here too. Increment the revision for either expected or actual changes so a simultaneous coach save cannot overwrite settings.

`date` changes only the selected date. `series` changes the selected and later dates in the same term that have no recorded actual attendance; do not rewrite expected history for already recorded sessions or other terms. Return a conflict if the operation can no longer be applied consistently; never silently overwrite a concurrent edit. Audit affected dates and the staff actor. Existing manual-session creation is unchanged: staff set the expected number on the resulting session/term from the staffing board.

### POST /shifts/:taskId/register/handoff

Input `{}`. Recheck the assignment and exact source mapping, then return `{ schemaVersion: 1, code: "<opaque base64url code>" }`. The code must be random (at least 32 bytes), single-use, short-lived (at most 60 seconds), stored only as a hash and bound to the coach, exact source/date and Members audience. A read of the register context must not mint or consume a code. Refuse count-mode assignments.

ECCP posts the code in a form body only to the fixed Members endpoint `/api/integrations/eccp/register/open`. No token in query strings, no caller-provided destination, no admin cookie, no general Members role. Never log handoff codes, form bodies or returned participant data.

## Required Members work (separate backend change)

1. Implement the fixed POST handoff receiver. Require ECCP origin, exchange and atomically consume the code over a separately authenticated server-to-server EFN endpoint. Fail closed on expired/replayed codes, assignment revocation, cancellation, wrong audience or backend failure. A code must not itself be trusted as a plain coach ID or source key.
2. Establish a short-lived HttpOnly, Secure, host-only, SameSite session scoped to that assignment and source/date; redirect to a clean URL for that existing register. Revalidate live assignment on every register read and every mutation, and make logout/revocation effective. Do not put a coach on `ADMIN_EMAILS` or `CHECKIN_EMAILS`, or return a fabricated Supabase `User` from the general staff helper.
3. Resolve source keys from the schedule feed: `occurrence:<uuid>`, `course-run:<uuid>:<YYYY-MM-DD>`, `private-booking:<uuid>`. Verify target date, current status and ownership. Run/date access must not expose other weeks. Unknown source formats fail closed.
4. Reuse `RegisterView`, `FoundationRegisterView`/the existing run attendance logic, and the private check-in view/components. Factor the private page into a shared component if needed. Current run check-in screens explicitly limit the offering slug to Beginners Foundation: extend/reuse the run logic for other supported courses and camps before claiming all run-based offerings work.
5. Enforce scope on all subordinate API paths: booking check-in, course date check-in, private-place check-in, permitted undo, participant lookup and walk-in/private-door payment operations. Test cross-session booking IDs and private place IDs. The general `getAuthedCheckinStaff()` must not become a blanket ECCP bypass. Preserve waiver and collection controls and admin-only boundaries.
6. Preserve accurate audit attribution. ECCP coach UUIDs are not Members auth-user IDs; do not write them into existing auth-user foreign keys or silently record all coaches as a shared administrator. A maintainer-approved audit mapping/schema change may be required.
7. Reuse existing QR/join and payment handoffs only where the offering permits them. In-progress sessions require the existing door booking path; an ordinary online booking URL can refuse after the session starts or use a different price. Private guest registration is distinct from paying for additional places. Capacity, booking cutoff, waiver, price and payment confirmation remain controlled by existing Members logic. After a successful booking, refresh the existing register; only confirmed eligible bookings can check in. No QR for count-only school sessions.

The Members/EFN scoped-session exchange and revalidation endpoints are backend-owned, not implemented by the ECCP client in this change. Agree their exact service credentials and error contract before release. Do not request a maintainer's credentials.

## Error contract

Use HTTP 403 `register_forbidden` for assignment access loss, 404 `register_not_available` for absent mappings, 409 `attendance_conflict` for stale revisions, 403 `attendance_read_only` for blocked edits and 503 `register_off` while disabled. Unknown schemas or malformed responses must yield an unavailable message, never an empty list or a reported save. A handoff error must not redirect to a generic register index.

## Acceptance and release checklist

- Feature off: no buttons or working new API routes; existing coach check-in unaffected.
- Feature on in staging: accepted assigned coaches, including cover and assistant coaches, open the correct date for weekly sessions, events, every supported course/camp type and private booking kind.
- Pending/declined/withdrawn assignments, replaced cover, cancellation, guessed task/source/booking IDs, another course date, expired/replayed grants and dependency outages cannot read or mutate a register.
- Existing Members users retain admin and door workflows without ECCP scope leaking into them.
- Named records stay in Members, with waiver/medical/emergency/collection information preserved. Register and subordinate writes use the same current assignment scope.
- QR door payment, guest joining and refresh tested against the real existing flows, including full capacity, cutoff and payment failure. No alternative pricing or duplicate payment implementation.
- School term expected count 20 and actual 17 are shown on the correct date. Save 0, leave another date unrecorded, correct a saved count, race two coaches, revoke access during an open form and verify term totals. Above-expected attendance is allowed. Changing future expected counts preserves recorded history.
- Verify audit identity and corrections across both backends, then run end-to-end tests before setting `ECCP_REGISTERS_ENABLED=true` in production.

ECCP automated tests cover contract validation, disabled/auth/origin gates, server-derived identity, no browser-selected mapping, zero attendance, concurrency revisions, denied assignments, malformed/unavailable backends and constrained handoffs. They do not prove the not-yet-implemented backend or the live Members session exchange works.
