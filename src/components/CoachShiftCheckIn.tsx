"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ShiftAttendance = {
  id: string;
  attendance?: "unconfirmed" | "attended" | "absent" | "unresolved" | null;
  checkedInAt?: string | null;
  canCheckIn?: boolean;
};

const timeFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const attendanceText = { attended: "Attendance confirmed", absent: "Marked absent", unresolved: "Waiting for staff to confirm" };
// A request can outlive its card when the coach navigates between pages.
const checkInsInFlight = new Set<string>();

export function CoachShiftCheckIn({ shift, disabled = false }: { shift: ShiftAttendance; disabled?: boolean }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkIn() {
    if (disabled || checkedIn || checkInsInFlight.has(shift.id)) return;
    checkInsInFlight.add(shift.id);
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/shifts/${shift.id}/check-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data?.error ?? "Something went wrong. Try again.");
        return;
      }
      setCheckedIn(true);
      router.refresh();
    } catch {
      setError("Couldn't reach ECCP. Check your connection and try again.");
    } finally {
      checkInsInFlight.delete(shift.id);
      setSubmitting(false);
    }
  }

  if (shift.attendance === "attended" && shift.checkedInAt) {
    return <p role="status" className="mt-3 text-sm font-bold text-ink">
      ✓ Checked in at <time dateTime={shift.checkedInAt}>{timeFormat.format(new Date(shift.checkedInAt))}</time>
    </p>;
  }
  if (shift.attendance && shift.attendance !== "unconfirmed") {
    return <p className="mt-3 text-sm font-bold text-ink">{attendanceText[shift.attendance]}</p>;
  }
  if (checkedIn) return <p role="status" className="mt-3 text-sm font-bold text-ink">You&apos;re checked in. Have a great session!</p>;

  return <>
    {shift.canCheckIn && <button type="button" disabled={disabled || submitting} className="mt-3 w-full rounded-xl bg-blue px-4 py-4 text-lg font-bold text-white hover:bg-blue-dark disabled:opacity-50 sm:w-auto" onClick={checkIn}>
      {submitting ? "Checking in…" : "I’m Here"}
    </button>}
    {error && <p role="alert" className="mt-3 rounded-lg border border-red bg-red/10 p-3 text-sm font-semibold text-ink">{error}</p>}
  </>;
}
