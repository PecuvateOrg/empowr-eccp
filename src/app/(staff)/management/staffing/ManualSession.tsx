"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { isoDate, whenText } from "@/lib/efn-staffing";

// Manual sessions (ECCP #120): after-school clubs and external events that Members doesn't schedule.
// EFN makes the dates and runs every staffing rule; this form only collects the choices and shows EFN's preview.

const field = "rounded-lg border border-border bg-card p-2 text-sm";
const button = "rounded-lg bg-blue px-3 py-2 text-sm font-bold text-white hover:bg-blue-dark disabled:opacity-50";
const DAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [7, "Sun"]] as const;
const ROLES = ["Head Coach", "Assistant Coach", "Junior Assistant Coach", "Other role"];
const TYPES = [["after_school_club", "After-school club"], ["external_event", "External event"], ["other", "Other"]];
type Clash = { date: string; title: string; startsAt: string; endsAt: string; venue: string | null; fromMembers: boolean };
type Preview = { sessions: { date: string; startsAt: string; endsAt: string; exists: boolean }[]; excluded: string[]; clashes?: Clash[] };


async function send(path: string, body: object): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  try {
    const res = await fetch(`/api/management/staffing/${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, data: await res.json().catch(() => ({})) };
  } catch { return { ok: false, data: { error: "Couldn't reach ECCP. Check your connection and try again." } }; }
}
const dayText = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export function NewSessionForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [seriesId, setSeriesId] = useState(() => crypto.randomUUID());
  const [f, setF] = useState({ type: "after_school_club", title: "", venueName: "", address: "", postcode: "", instructions: "",
    repeat: "weekly", date: "", from: "", to: "", startTime: "15:30", endTime: "16:30", excluded: "" });
  const [days, setDays] = useState<number[]>([]);
  const [places, setPlaces] = useState<Record<string, number>>({ "Head Coach": 1, "Assistant Coach": 1 });
  const [preview, setPreview] = useState<Preview | null>(null);
  const [msg, setMsg] = useState<{ error: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setPreview(null); };

  const body = () => ({
    seriesId, type: f.type, title: f.title, instructions: f.instructions,
    venue: { name: f.venueName, address: f.address, postcode: f.postcode },
    startTime: f.startTime, endTime: f.endTime, repeat: f.repeat,
    ...(f.repeat === "once" ? { date: f.date } : { from: f.from, to: f.to, weekdays: days }),
    excluded: f.excluded.split(/[\s,]+/).filter(Boolean).map(isoDate),
    positions: Object.entries(places).filter(([, n]) => n > 0).map(([role, count]) => ({ role, count })),
  });
  async function run(create: boolean) {
    setBusy(true); setMsg(null);
    const r = await send(create ? "manual-sessions" : "manual-sessions/preview", body());
    if (!r.ok) setMsg({ error: true, text: String(r.data.error ?? "Something went wrong. Try again.") });
    else if (!create) setPreview(r.data as unknown as Preview);
    else {
      setMsg({ error: false, text: `Created ${r.data.created ?? 0} session(s)${Number(r.data.existing) ? `; ${r.data.existing} already existed` : ""}. Assign coaches below; the board shows the next 8 weeks, so later dates appear as they come into view.` });
      setPreview(null); setSeriesId(crypto.randomUUID()); setOpen(false); router.refresh();
    }
    setBusy(false);
  }

  if (!open) return <div className="mt-6">
    {msg && <p role="status" className="mb-3 rounded-lg border border-border bg-blue-pale p-3 text-sm font-semibold text-ink">{msg.text}</p>}
    <button type="button" className={button} onClick={() => setOpen(true)}>+ New session or school term</button>
  </div>;
  const fresh = preview?.sessions.filter(s => !s.exists).length ?? 0;
  return <section aria-labelledby="new-h" className="mt-6 rounded-xl border border-border bg-card p-4 text-sm">
    <h2 id="new-h" className="text-lg font-bold">New session or school term</h2>
    <p className="mt-1 text-muted">For work that isn&apos;t booked through Members. Times are UK time.</p>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1">Type<select className={field} value={f.type} onChange={set("type")}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      <label className="grid gap-1">Name<input className={field} value={f.title} onChange={set("title")} placeholder="St Mary's skate club" /></label>
      <label className="grid gap-1">Venue<input className={field} value={f.venueName} onChange={set("venueName")} /></label>
      <label className="grid gap-1">Postcode<input className={field} value={f.postcode} onChange={set("postcode")} /></label>
      <label className="grid gap-1 sm:col-span-2">Address<input className={field} value={f.address} onChange={set("address")} /></label>
      <label className="grid gap-1 sm:col-span-2">Instructions for coaches<textarea className={field} rows={2} value={f.instructions} onChange={set("instructions")} placeholder="Sign in at reception. Kit is in the PE store." /></label>
      <label className="grid gap-1">Start<input type="time" className={field} value={f.startTime} onChange={set("startTime")} /></label>
      <label className="grid gap-1">End<input type="time" className={field} value={f.endTime} onChange={set("endTime")} /></label>
    </div>
    <fieldset className="mt-3"><legend className="font-semibold">How often</legend>
      <label className="mr-4"><input type="radio" checked={f.repeat === "once"} onChange={() => { setF({ ...f, repeat: "once" }); setPreview(null); }} /> One date</label>
      <label><input type="radio" checked={f.repeat === "weekly"} onChange={() => { setF({ ...f, repeat: "weekly" }); setPreview(null); }} /> Weekly for a term</label>
    </fieldset>
    {f.repeat === "once"
      ? <label className="mt-2 grid max-w-xs gap-1">Date<input type="date" className={field} value={f.date} onChange={set("date")} /></label>
      : <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1">Term starts<input type="date" className={field} value={f.from} onChange={set("from")} /></label>
        <label className="grid gap-1">Term ends<input type="date" className={field} value={f.to} onChange={set("to")} /></label>
        <fieldset className="sm:col-span-2"><legend>Weekdays</legend>{DAYS.map(([n, l]) =>
          <label key={n} className="mr-3"><input type="checkbox" checked={days.includes(n)} onChange={e => { setDays(e.target.checked ? [...days, n] : days.filter(d => d !== n)); setPreview(null); }} /> {l}</label>)}
          {days.length > 1 && <p className="mt-1 text-muted">Each weekday is its own series, so &quot;assign the whole series&quot; on a Monday fills Mondays only.</p>}
        </fieldset>
        <label className="grid gap-1 sm:col-span-2">Dates to leave out (half-term, INSET, closures)<input className={field} value={f.excluded} onChange={set("excluded")} placeholder="26/10/2026, 27/10/2026" /></label>
      </div>}
    <fieldset className="mt-3"><legend className="font-semibold">Places on each date</legend>
      <div className="flex flex-wrap gap-3">{ROLES.map(r => <label key={r} className="flex items-center gap-1">{r}
        <input type="number" min={0} max={10} className={`${field} w-16`} value={places[r] ?? 0} onChange={e => { setPlaces({ ...places, [r]: Number(e.target.value) }); setPreview(null); }} /></label>)}</div>
    </fieldset>
    {msg && <p role={msg.error ? "alert" : "status"} className={`mt-3 rounded-lg border p-3 font-semibold text-ink ${msg.error ? "border-red bg-red/10" : "border-border bg-blue-pale"}`}>{msg.text}</p>}
    {preview && <div className="mt-3 rounded-lg border border-border p-3">
      <p className="font-semibold">{fresh} new date(s){preview.excluded.length ? `, ${preview.excluded.length} left out` : ""}:</p>
      <ul className="mt-1 columns-2 sm:columns-3">{preview.sessions.map(s => <li key={s.date}>{whenText(s.startsAt, s.endsAt)}{s.exists ? " (already made)" : ""}</li>)}</ul>
      {preview.excluded.length > 0 && <p className="mt-1 text-muted">Left out: {preview.excluded.map(dayText).join(", ")}</p>}
      {!!preview.clashes?.length && <div role="alert" className="mt-2 rounded-lg border border-red bg-red/10 p-2">
        <p className="font-semibold">{preview.clashes.length} date(s) overlap a session that already exists. Check this isn&apos;t the same session twice:</p>
        <ul className="mt-1">{preview.clashes.slice(0, 10).map((c, i) => <li key={i}>{whenText(c.startsAt, c.endsAt)} · {c.title}{c.venue ? ` · ${c.venue}` : ""}{c.fromMembers ? " (from Members)" : ""}</li>)}</ul>
      </div>}
    </div>}
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className={button} disabled={busy} onClick={() => run(false)}>Preview dates</button>
      <button type="button" className={button} disabled={busy || !preview || fresh === 0} onClick={() => run(true)}>Create {fresh || ""} session(s)</button>
      <button type="button" className="font-semibold text-blue" onClick={() => setOpen(false)}>Cancel</button>
    </div>
  </section>;
}

const ukTime = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));

/** Change or cancel a manual session: this date, or this and later dates in its series. */
export function EditManual({ s, onDone }: { s: { id: string; title: string; startsAt: string; endsAt: string; instructions: string | null; venue: { name: string | null; address: string | null; postcode: string | null } | null }; onDone: (lines: string[], error: boolean) => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [scope, setScope] = useState<"date" | "series">("date");
  const [e, setE] = useState({ startTime: ukTime(s.startsAt), endTime: ukTime(s.endsAt), venueName: s.venue?.name ?? "", postcode: s.venue?.postcode ?? "", address: s.venue?.address ?? "", instructions: s.instructions ?? "" });
  const set = (k: keyof typeof e) => (ev: { target: { value: string } }) => setE({ ...e, [k]: ev.target.value });
  async function go(body: object, verb: string) {
    setBusy(true);
    const r = await send(`sessions/${s.id}/edit`, { scope, ...body });
    if (!r.ok) onDone([String(r.data.error ?? "Something went wrong. Try again.")], true);
    else {
      const flagged = Number(r.data.flagged ?? 0);
      const skipped = (r.data.skipped ?? []) as string[];
      onDone([`${verb} ${r.data.changed ?? 0} date(s).`, ...(flagged ? [`${flagged} date(s) already had coaches, so they're waiting for review above. Tell those coaches.`] : []),
        ...skipped.map(t => "Not changed · " + t)], skipped.length > 0);
      setOpen(false); router.refresh();
    }
    setBusy(false);
  }
  if (!open) return <button type="button" className="mt-3 ml-4 text-sm font-semibold text-blue" onClick={() => setOpen(true)}>Edit or cancel</button>;
  return <div className="mt-3 grid gap-2 border-t border-border pt-3 text-sm sm:grid-cols-2">
    <label className="grid gap-1">Start<input type="time" className={field} value={e.startTime} onChange={set("startTime")} /></label>
    <label className="grid gap-1">End<input type="time" className={field} value={e.endTime} onChange={set("endTime")} /></label>
    <label className="grid gap-1">Venue<input className={field} value={e.venueName} onChange={set("venueName")} /></label>
    <label className="grid gap-1">Postcode<input className={field} value={e.postcode} onChange={set("postcode")} /></label>
    <label className="grid gap-1 sm:col-span-2">Address<input className={field} value={e.address} onChange={set("address")} /></label>
    <label className="grid gap-1 sm:col-span-2">Instructions for coaches<textarea rows={2} className={field} value={e.instructions} onChange={set("instructions")} /></label>
    <label className="grid gap-1 sm:col-span-2">Apply to<select className={field} value={scope} onChange={ev => setScope(ev.target.value as "date" | "series")}>
      <option value="date">This date only</option><option value="series">This and every later date in the series</option></select></label>
    <div className="flex flex-wrap gap-2 sm:col-span-2">
      <button type="button" className={button} disabled={busy} onClick={() => go({ startTime: e.startTime, endTime: e.endTime, venue: { name: e.venueName, address: e.address, postcode: e.postcode }, instructions: e.instructions }, "Changed")}>Save changes</button>
      <button type="button" className="rounded-lg border border-red px-3 py-2 font-bold text-ink disabled:opacity-50" disabled={busy}
        onClick={() => window.confirm(`Cancel ${scope === "series" ? "this and every later date" : "this date"} of ${s.title}? Coaches stay on record and staff decide any pay.`) && go({ cancelled: true }, "Cancelled")}>Cancel {scope === "series" ? "these dates" : "this date"}</button>
      <button type="button" className="font-semibold text-blue" onClick={() => setOpen(false)}>Close</button>
    </div>
  </div>;
}
