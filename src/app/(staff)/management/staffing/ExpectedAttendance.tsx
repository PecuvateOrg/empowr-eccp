"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { attendanceCount } from "@/lib/session-register";

export type CountSettings = { mode: "count"; expected: number | null; actual: number | null; revision: number };
export function ExpectedAttendance({ id, attendance }: { id: string; attendance: CountSettings }) {
  const router = useRouter();
  const [expected, setExpected] = useState(attendance.expected === null ? "" : String(attendance.expected));
  const [scope, setScope] = useState("date");
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState("");
  const number = expected.trim() === "" ? null : /^\d+$/.test(expected.trim()) ? Number(expected) : NaN;
  return <form className="mt-4 space-y-2 rounded-lg border border-border p-3 text-sm" onSubmit={async event => {
    event.preventDefault();
    if (conflict || (number !== null && !attendanceCount(number))) return;
    setBusy(true); setNotice("");
    try {
      const response = await fetch(`/api/management/session-attendance/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expected: number, scope, revision: attendance.revision }) });
      const data = await response.json().catch(() => ({}));
      if (response.status === 409) setConflict(true);
      setNotice(response.ok ? "Expected attendance saved." : data.error ?? "Could not save expected attendance.");
      if (response.ok) router.refresh();
    } catch { setNotice("Couldn't reach the coach platform. Reload to confirm whether it saved."); }
    setBusy(false);
  }}>
    <h4 className="font-bold">Attendance count</h4>
    <p>Recorded: {attendance.actual ?? "Not recorded"}</p>
    <label className="grid max-w-xs gap-1">Expected people per session
      <input type="number" min="0" max="100000" step="1" inputMode="numeric" value={expected} disabled={busy || conflict} onChange={event => setExpected(event.target.value)} className="min-h-11 rounded-lg border border-border bg-card p-2" />
    </label>
    <label className="grid max-w-xs gap-1">Apply to
      <select value={scope} disabled={busy || conflict} onChange={event => setScope(event.target.value)} className="min-h-11 rounded-lg border border-border bg-card p-2">
        <option value="date">This date</option><option value="series">This and later dates in this term</option>
      </select>
    </label>
    <p className="text-muted">Leave blank if unknown. Changes to the term apply to future dates without a recorded attendance count.</p>
    <button type="submit" disabled={busy || conflict || (number !== null && !attendanceCount(number))} className="min-h-11 rounded-lg bg-blue px-3 py-2 font-bold text-white disabled:opacity-50">Save expected attendance</button>
    {notice && <p role="status">{notice}</p>}
    {conflict && <button type="button" className="min-h-11 font-semibold text-blue" onClick={() => window.location.reload()}>Reload attendance settings</button>}
  </form>;
}
