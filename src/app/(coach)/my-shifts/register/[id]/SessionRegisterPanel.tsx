"use client";
import { useState } from "react";
import { MEMBERS_REGISTER_HANDOFF, attendanceCount, type SessionRegister } from "@/lib/session-register";

const button = "min-h-11 rounded-lg bg-blue px-4 py-3 text-sm font-bold text-white hover:bg-blue-dark disabled:opacity-50";
export function SessionRegisterPanel({ id, initial }: { id: string; initial: SessionRegister }) {
  const [register, setRegister] = useState(initial);
  const [actual, setActual] = useState(initial.mode === "count" && initial.actual !== null ? String(initial.actual) : "");
  const [busy, setBusy] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null);
  async function send(body: object) {
    setBusy(true); setNotice(null);
    try {
      const response = await fetch(`/api/shifts/${id}/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 409) setConflict(true);
        setNotice({ error: true, text: data.error ?? "Could not save. Please try again." });
      } else if (body && "action" in body && body.action === "open" && typeof data.code === "string") {
        // A POST keeps the single-use handoff credential out of URLs, referrers and history.
        const form = document.createElement("form");
        form.method = "POST"; form.action = MEMBERS_REGISTER_HANDOFF;
        const input = document.createElement("input"); input.type = "hidden"; input.name = "code"; input.value = data.code;
        form.append(input); document.body.append(form); form.submit(); form.remove();
      } else if (data.register?.mode === "count") {
        setRegister(data.register); setActual(String(data.register.actual));
        setNotice({ error: false, text: "Attendance saved." });
      } else setNotice({ error: true, text: "Could not confirm the result. Reload before trying again." });
    } catch { setNotice({ error: true, text: "Couldn't reach the coach platform. Check your connection and reload to confirm whether it saved." }); }
    setBusy(false);
  }
  const count = /^\d+$/.test(actual.trim()) ? Number(actual) : NaN;
  return <section className="mt-6 space-y-4 rounded-xl border border-border bg-card p-4">
    {notice && <p role={notice.error ? "alert" : "status"} className={`rounded-lg border p-3 text-sm font-semibold text-ink ${notice.error ? "border-red bg-red/10" : "border-border bg-blue-pale"}`}>{notice.text}</p>}
    {register.mode === "members" ? <>
      <p className="text-sm">Open this session&apos;s existing Members register to check skaters in and use the available booking and payment options.</p>
      <button type="button" disabled={busy} className={button} onClick={() => send({ action: "open" })}>{busy ? "Opening…" : "Open skater register"}</button>
    </> : <>
      <p className="text-sm text-muted">The school or organiser keeps the named register. Record how many people attended this date.</p>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <div><dt className="text-muted">Expected</dt><dd className="mt-1 text-xl font-bold">{register.expected ?? "Not set"}</dd></div>
        <div><dt className="text-muted">Recorded attendance</dt><dd className="mt-1 text-xl font-bold">{register.actual ?? "Not recorded"}</dd></div>
      </dl>
      <form className="space-y-3" onSubmit={event => { event.preventDefault(); if (attendanceCount(count) && !conflict && register.canEdit) send({ action: "count", actual: count, revision: register.revision }); }}>
        <label className="grid max-w-xs gap-1 text-sm font-semibold">How many attended?
          <input type="number" inputMode="numeric" min="0" max="100000" step="1" required value={actual} disabled={busy || !register.canEdit || conflict}
            onChange={event => setActual(event.target.value)} className="min-h-11 rounded-lg border border-border bg-card px-3 py-2" />
        </label>
        <p className="text-sm text-muted">Enter 0 if nobody attended. An empty field means attendance has not been recorded.</p>
        {register.canEdit && <button type="submit" className={button} disabled={busy || conflict || !attendanceCount(count)}>{busy ? "Saving…" : "Save attendance"}</button>}
        {!register.canEdit && <p className="text-sm text-muted">This attendance record is read only. Contact staff if it needs correcting.</p>}
      </form>
      {register.term && <div className="border-t border-border pt-4 text-sm">
        <h2 className="font-bold">{register.term.label}</h2>
        <p className="mt-1">{register.term.actualTotal} attendances across {register.term.recordedSessions} recorded sessions of {register.term.totalSessions}.</p>
        <p className="text-muted">This counts visits across the term, not individual children.</p>
      </div>}
    </>}
    <button type="button" className="min-h-11 text-sm font-semibold text-blue" disabled={busy} onClick={() => window.location.reload()}>Reload register</button>
  </section>;
}
