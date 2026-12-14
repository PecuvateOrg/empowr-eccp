import Link from "next/link";
import { redirect } from "next/navigation";
import { can, getCurrentCoach } from "@/lib/auth";
import { getProgress, completedCount } from "@/lib/progress";
import { getAttempts } from "@/lib/assessment";
import { courseModules } from "@/lib/safeguarding-course";
import { efn } from "@/lib/efn-client";
import { coachUnreadCount } from "@/lib/coach-messages";
import { coachingGradeEnabled, toCoachingGrade } from "@/lib/coaching-grade";
import { getDb } from "@/lib/supabase";
import { checkInEnabled, efnMessage, londonDate, shiftScreensEnabled, venueText, whenText } from "@/lib/efn-staffing";
import type { CoachShift } from "@/app/(coach)/my-shifts/MyShiftsList";
import { CoachShiftCheckIn } from "@/components/CoachShiftCheckIn";
import { FreelancerOnboardingCard, freelancerOnboardingState } from "@/components/FreelancerOnboardingCard";
import { FreelancerReadyWelcome } from "@/components/FreelancerReadyWelcome";

export const dynamic = "force-dynamic";

export default async function CoachDashboardPage() {
 const coach = await getCurrentCoach();
 if (!coach) redirect("/login");
 const [progress, attempts] = await Promise.all([getProgress(coach.id), getAttempts(coach.id)]);
 const shiftsEnabled = shiftScreensEnabled();
 const showFreelancer = shiftsEnabled && coach.admin_role === "coach";
 const freelancerState = showFreelancer ? await freelancerOnboardingState(coach.id) : null;
 const shiftResult = shiftsEnabled ? await efn(`/shifts?from=${londonDate(-1)}`, { coachId: coach.id }) : null;
 const shifts = shiftResult && Array.isArray(shiftResult.data.shifts) ? shiftResult.data.shifts as CoachShift[] : null;
 const today = londonDate();
 const activeShifts = (shifts ?? []).filter(s => s.sessionStatus !== "cancelled" && s.response !== "declined")
  .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
 const upcoming = activeShifts.filter(s => Date.parse(s.endsAt) > Date.parse(today));
 const nextShift = upcoming[0];
 const attendanceEnabled = checkInEnabled();
 const attendanceShifts = attendanceEnabled ? activeShifts.filter(s => s.canCheckIn ||
  (s.attendance === "attended" && s.checkedInAt && londonDate(0, new Date(s.checkedInAt)) === today)) : [];
 const displayedShifts = activeShifts.filter(s => s === nextShift || attendanceShifts.includes(s));
 const pending = upcoming.filter(s => s.kind === "shift" && s.response === "pending").length;
 const messagingEnabled = process.env.ECCP_MESSAGING_ENABLED === "true";
 const unreadMessages = messagingEnabled ? await coachUnreadCount(coach.id).catch(() => null) : null;
 // Only show the Head Coach-only requirement when a verified coaching grade is available.
 const grade = coachingGradeEnabled()
  ? toCoachingGrade((await getDb().from("coaches").select("coaching_grade").eq("id", coach.id).maybeSingle()).data?.coaching_grade)
  : null;
 const completed = completedCount(progress);
 const total = courseModules.length;
 const passed = attempts.some(a => a.passed);
 const status = passed ? "Completed" : completed === 0 ? "Not started" : "In progress";
 return <main>
  {freelancerState === "ready" && <FreelancerReadyWelcome firstName={coach.full_name.split(" ")[0]} />}
  <p className="text-xs font-black uppercase tracking-widest text-red-dark">Empowr Certified Coaching Programme</p>
  <h1 className="mt-3 text-ink text-xl font-bold tracking-tight sm:text-2xl">Welcome back, {coach.full_name.split(" ")[0]}!</h1>
  <p className="mt-3 max-w-3xl text-muted">Your coaching hub — check shifts, stay connected and keep your training up to date.</p>
  <section className="mt-8 rounded-2xl border border-border bg-card p-6">
   <div className="flex flex-wrap items-center justify-between gap-3">
    <h2 className="text-xl font-bold text-ink">My Shifts</h2>
    {shiftsEnabled && <Link className="text-sm font-bold text-blue hover:underline" href="/my-shifts">View all my shifts →</Link>}
   </div>
   {!shiftsEnabled ? <p className="mt-3 text-sm text-muted">Shift scheduling is not enabled.</p>
    : !shifts ? <p role="alert" className="mt-3 text-sm text-muted">{efnMessage(shiftResult?.status ?? 503, shiftResult?.data.error)}</p>
    : <>
      {displayedShifts.length > 0 ? <div className="mt-4 space-y-3">
       {displayedShifts.map(shift => <article key={shift.id} className="rounded-xl border border-border p-4">
        {shift === nextShift && <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Next upcoming shift</p>}
        <h3 className="font-bold text-ink"><Link href="/my-shifts" className="hover:underline">{shift.title}</Link></h3>
        <p className="mt-1 text-sm font-semibold text-blue">{whenText(shift.startsAt, shift.endsAt)}</p>
        <p className="mt-1 text-sm text-muted">{venueText(shift.venue)} · {shift.role}</p>
        <p className="mt-2 text-xs font-semibold text-muted">{shift.response === "pending" ? "Waiting for your answer" : shift.response === "accepted" ? "Accepted" : "Assigned"}</p>
        {attendanceEnabled && <CoachShiftCheckIn shift={shift} />}
       </article>)}
      </div> : <p className="mt-3 text-sm text-muted">You have no upcoming shifts.</p>}
      {pending > 0 && <Link href="/my-shifts" className="mt-3 inline-block text-sm font-bold text-blue hover:underline">{pending} {pending === 1 ? "shift is" : "shifts are"} waiting for your response →</Link>}
     </>}
  </section>
  <div className="mt-6 grid gap-4 sm:grid-cols-2">
   <section className="rounded-2xl border border-border bg-card p-6">
    <h2 className="text-lg font-bold text-ink">My Messages</h2>
    {!messagingEnabled ? <p className="mt-2 text-sm text-muted">Messaging is not enabled yet.</p> : <>
     {unreadMessages === null
      ? <p role="status" className="mt-3 text-sm text-muted">Unable to check new messages right now.</p>
      : <Link href="/messages" className="mt-3 block rounded-xl border border-border bg-blue-pale p-3 text-sm font-bold text-blue-dark hover:underline">
       {unreadMessages > 0 ? `You have ${unreadMessages} new ${unreadMessages === 1 ? "message" : "messages"}` : "You're all caught up."}
      </Link>}
     <div className="mt-4 flex flex-wrap gap-2">
      <Link href="/messages#new-message" className="inline-flex min-h-11 items-center rounded-xl bg-blue px-4 py-2 text-sm font-bold text-white hover:bg-blue-dark">+ Start a New Message</Link>
      <Link href="/messages" className="inline-flex min-h-11 items-center rounded-xl border border-blue px-4 py-2 text-sm font-bold text-blue-dark hover:bg-blue-pale">Open Messages</Link>
     </div>
    </>}
   </section>
   <section className="rounded-2xl border border-border bg-card p-6">
    <h2 className="text-lg font-bold text-ink">My Training &amp; Compliance</h2>
    <p className="mt-2 text-sm text-muted">See what you have completed and what is being introduced next.</p>
    <ul className="mt-4 divide-y divide-border rounded-xl border border-border" aria-label="Training and compliance overview">
     <li className="flex flex-wrap items-center justify-between gap-2 p-3">
      <div>
       <p className="font-semibold text-ink">Safeguarding training</p>
       <p className="text-xs text-muted">{passed ? "Assessment passed" : `${completed} of ${total} modules complete`}</p>
      </div>
      <span className="rounded-full bg-blue-pale px-3 py-1 text-sm font-bold text-blue-dark">{status}</span>
     </li>
     {[...(grade === "head_coach" ? ["First Aid training"] : []), "DBS check", "Additional training"].map(item => (
      <li key={item} className="flex flex-wrap items-center justify-between gap-2 p-3">
       <span className="font-semibold text-ink">{item}</span>
       <span className="rounded-full border border-border px-3 py-1 text-xs font-bold text-muted">Coming soon</span>
      </li>
     ))}
    </ul>
    <p className="mt-3 text-xs text-muted">Coming soon means tracking is not available yet; it does not indicate missing or failed compliance.</p>
    <Link className="mt-4 inline-flex rounded-full border border-blue px-4 py-2 text-sm font-bold text-blue-dark hover:bg-blue-pale" href="/training">Open Training &amp; Compliance</Link>
   </section>
   <section className="rounded-2xl border border-border bg-card p-6">
    <h2 className="text-lg font-bold text-ink">My Profile</h2>
    <p className="mt-2 text-sm text-muted">Your coaching grade, contact details and availability.</p>
    <Link className="mt-4 inline-flex rounded-full border border-blue px-4 py-2 text-sm font-bold text-blue-dark hover:bg-blue-pale" href="/profile">View profile</Link>
   </section>
   {showFreelancer && <FreelancerOnboardingCard state={freelancerState} />}
   {can(coach, "view_management") && <section className="rounded-2xl border border-border bg-card p-6">
    <h2 className="text-lg font-bold text-ink">Management</h2>
    <p className="mt-2 text-sm text-muted">Open the staff management area.</p>
    <Link className="mt-4 inline-flex rounded-full border border-blue px-4 py-2 text-sm font-bold text-blue-dark" href="/management">Open management</Link>
   </section>}
  </div>
 </main>;
}
