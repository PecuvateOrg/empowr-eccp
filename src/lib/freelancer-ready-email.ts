import "server-only";
import { getDb } from "./supabase";
import { efn } from "./efn-client";
import { sendEmail } from "./emails/send-email";
import { shiftScreensEnabled } from "./efn-staffing";
import { freelancerReadyEmail } from "./freelancer-ready-email-template";

// Once per coach: when EFN reports a certified coach as "ready" to become an Empowr freelancer,
// email them a congratulations with the way in. Runs inside the daily 08:00 UTC cron.
// Off unless ECCP_FREELANCER_READY_EMAIL_ENABLED=true (needs planning/sql/freelancer-ready-email.sql)
// and shift screens are on (the onboarding card and pop-up only show then).
// The marker is claimed BEFORE the send, so two runs can't both email; a failed send clears it
// so tomorrow's run tries again.

const FROM = "Empowr ECCP <eccp@empowrcic.org>";
export const freelancerReadyEmailEnabled = () =>
  process.env.ECCP_FREELANCER_READY_EMAIL_ENABLED === "true" && shiftScreensEnabled();

export async function runFreelancerReadyEmails(): Promise<{ checked: number; sent: number; failed: number } | { skipped: "disabled" }> {
  if (!freelancerReadyEmailEnabled()) return { skipped: "disabled" };
  const db = getDb();
  const { data: candidates, error } = await db.from("coaches")
    .select("id, email, full_name, certificates!inner(id)")
    .eq("admin_role", "coach").is("freelancer_ready_emailed_at", null);
  if (error) throw new Error(`candidate lookup failed: ${error.message}`);
  const coaches = candidates ?? [];

  let sent = 0, failed = 0;
  for (const c of coaches) {
    const r = await efn("/onboarding", { coachId: c.id });
    if (r.data.state !== "ready") continue;
    const { data: claimed, error: claimError } = await db.from("coaches")
      .update({ freelancer_ready_emailed_at: new Date().toISOString() })
      .eq("id", c.id).is("freelancer_ready_emailed_at", null).select("id");
    if (claimError || !claimed?.length) continue;
    const { error: sendError } = await sendEmail({ from: FROM, to: c.email, ...freelancerReadyEmail(c.full_name) });
    if (sendError) {
      failed += 1;
      console.error("[freelancer-ready-email] send failed", c.id, sendError.name);
      await db.from("coaches").update({ freelancer_ready_emailed_at: null }).eq("id", c.id);
    } else sent += 1;
  }
  return { checked: coaches.length, sent, failed };
}
