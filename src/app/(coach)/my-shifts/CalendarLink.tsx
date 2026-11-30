"use client";
import { useState } from "react";

const button = "rounded-lg px-4 py-2 text-sm font-bold disabled:opacity-50";

// "Add to my calendar": one private link that Google, Apple and Outlook subscribe to.
export function CalendarLink({ initialUrl }: { initialUrl: string | null }) {
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null);
  async function make(reset: boolean) {
    if (reset && !window.confirm("Make a new link? Calendars using your old link will stop updating until you add the new one.")) return;
    setBusy(true); setNotice(null);
    try {
      const res = await fetch("/api/coach/calendar-link", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && typeof data.url === "string") { setUrl(data.url); setNotice({ error: false, text: reset ? "New link made. Add it to your calendar again." : "Your link is ready." }); }
      else setNotice({ error: true, text: data.error ?? "Something went wrong. Try again." });
    } catch { setNotice({ error: true, text: "Couldn't reach ECCP. Check your connection and try again." }); }
    setBusy(false);
  }
  async function copy() {
    if (!url) return;
    try { await navigator.clipboard.writeText(url); setNotice({ error: false, text: "Link copied." }); }
    catch { setNotice({ error: true, text: "Couldn't copy. Press and hold the link to copy it." }); }
  }
  const webcal = url?.replace(/^https:/, "webcal:");
  return <section className="mt-8 rounded-xl border border-border bg-card p-4" aria-labelledby="calendar-heading">
    <h2 id="calendar-heading" className="font-bold">Add your shifts to your calendar</h2>
    <p className="mt-2 text-sm text-muted">Your shifts appear in your Google, Apple or Outlook calendar (ones you have not answered yet show as tentative until you accept them), and changes and cancellations follow automatically. Apple and Outlook usually update within a few hours; Google can take up to a day. This page is always up to date.</p>
    <p className="mt-2 text-sm text-muted">Keep this link private: anyone with it can see your shifts.</p>
    {notice && <p role={notice.error ? "alert" : "status"} className={`mt-3 rounded-lg border p-3 text-sm font-semibold text-ink ${notice.error ? "border-red bg-red/10" : "border-border bg-blue-pale"}`}>{notice.text}</p>}
    {!url ? <button type="button" disabled={busy} onClick={() => make(false)} className={`${button} mt-4 bg-blue text-white`}>Get my calendar link</button>
      : <div className="mt-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <a href={webcal} className={`${button} bg-blue text-white`}>Apple or Outlook</a>
          <a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal ?? "")}`} target="_blank" rel="noopener noreferrer" className={`${button} border border-border`}>Google Calendar</a>
          <button type="button" onClick={copy} className={`${button} border border-border`}>Copy link</button>
        </div>
        <p className="break-all rounded-lg bg-blue-pale p-2 font-mono text-xs">{url}</p>
        <p className="text-xs text-muted">Outlook on the web: Add calendar → Subscribe from web, then paste the link.</p>
        <button type="button" disabled={busy} onClick={() => make(true)} className="text-sm font-bold text-blue underline disabled:opacity-50">Make a new link (stops the old one)</button>
      </div>}
  </section>;
}
