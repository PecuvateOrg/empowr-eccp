# Operations Workspace

This workspace owns ECCP deployment, environment configuration, and release checks.

## Deployment

- Platform: **AWS Amplify** (app `d2gj9srl8g530v`, eu-west-2), since 2026-11-18. Pushing to `main` deploys.
- Build: `amplify.yml` at the repo root. pnpm, `pnpm run build`, Node.js 22, app root `src/`.
- Domain: `eccp.empowrcic.org`, via an Amplify domain association (Route53 CNAME to CloudFront)
- Fallback: the Netlify site `empowr-eccp`, kept until about 2026-12-02 and then deleted along with `netlify.toml` and `src/netlify/`

## Environment Variables

Stored in AWS SSM at `/amplify/d2gj9srl8g530v/main/`: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `CRON_SECRET` and `ECCP_EFN_API_KEY`. Amplify passes them to the build only, and `amplify.yml` writes them to `.env.production` for the server. A new variable therefore needs an SSM entry **and** a redeploy. Never use Netlify environment variables.

## Scheduled and background work

- Renewal reminders: AWS EventBridge rule `eccp-renewal-reminders-daily` (08:00 UTC) calls `POST /api/cron/renewal-reminders` with the `CRON_SECRET` bearer token.
- Certificates: issued inside the request on Amplify. Staff can test PDF rendering from `/management` → "Test certificate PDF", which never uses up a certificate number.

## Process

1. Run lint, typecheck and build from `src/`.
2. Merge to `main`; Amplify builds and deploys.
3. After a deploy, check the live site and, if certificates changed, use the staff certificate test.

## Constraints

- Never commit secrets or deploy credentials.
- New background or scheduled work goes to AWS (EventBridge, or inline in the request), never to Netlify functions.
- A database change on the shared `empowr-cic` project is applied by Pecuvate maintainers; propose it as SQL in the PR.

## Staffing bookings calendar

Set `ECCP_BOOKINGS_GOOGLE_CALENDAR_ID` in the ECCP Amplify SSM path to the
calendar ID from Google Calendar's Integrate calendar settings, then redeploy.
Use Google sharing to give the relevant staffing team read access. The embed
uses each staff member's Google session. Keep the calendar private and use the
calendar ID, never a secret iCal address. Staff can open the calendar in a new
tab if their browser blocks sign-in within the embed.

After deployment, visit Management → Staffing with a staff account and verify
that the week view shows a known booking when signed in to Google with access.
Confirm a Google account without access cannot read bookings.

Coaches connect their own calendars through My Shifts → Add your shifts to
your calendar. The existing subscription shows accepted shifts, including
assignments to manually created sessions and school terms. Verify with a
coach-owned test subscription and an accepted test shift. Calendar providers
decide when subscriptions refresh.
