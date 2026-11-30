// A coach's personal shift calendar (iCalendar, RFC 5545). Pure: the caller supplies
// only the signed-in coach's shifts, already fetched from EFN.
import type { Venue } from "./efn-staffing";

export type FeedShift = {
  id: string; kind: string; role: string; title: string; startsAt: string; endsAt: string;
  venue: Venue | null; sessionStatus: string; response: string | null;
};

const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
function stamp(s: string | Date): string {
  const d = new Date(s);
  if (!Number.isFinite(d.getTime())) throw new Error("Invalid calendar timestamp");
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}
function fold(line: string): string {
  const encoder = new TextEncoder();
  let result = "", bytes = 0;
  for (const c of line) {
    const n = encoder.encode(c).length;
    if (bytes + n > 75) { result += "\r\n "; bytes = 1; }
    result += c; bytes += n;
  }
  return result;
}

/** What goes in the feed: accepted shifts, and pending ones marked tentative (owner, 2026-11-30). Declined and
 *  training places stay out. A cancelled session stays in, marked cancelled, so calendars drop it. */
export const inFeed = (s: FeedShift) => s.response === "accepted" || s.response === "pending";

// Calendar apps match events by UID, so an EFN change to a shift updates the same event.
export function formatShiftCalendar(shifts: FeedShift[], now: Date = new Date()): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Empowr CIC//ECCP Shifts//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:Empowr shifts", "X-WR-TIMEZONE:Europe/London", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
  const seen = new Set<string>();
  for (const s of shifts.filter(inFeed)) {
    if (!/^[a-zA-Z0-9_-]+$/.test(s.id) || seen.has(s.id)) continue;
    if (!(Date.parse(s.endsAt) > Date.parse(s.startsAt))) continue;
    seen.add(s.id);
    const cancelled = s.sessionStatus === "cancelled";
    const pending = !cancelled && s.response === "pending";
    const location = s.venue?.name ? [s.venue.name, s.venue.address, s.venue.postcode].filter(Boolean).join(", ") : "";
    lines.push("BEGIN:VEVENT", `UID:${s.id}@eccp.empowrcic.org`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(s.startsAt)}`, `DTEND:${stamp(s.endsAt)}`,
      `SUMMARY:${escapeText((cancelled ? "Cancelled: " : pending ? "Awaiting your reply: " : "") + s.title)}`,
      ...(location ? [`LOCATION:${escapeText(location)}`] : []),
      `DESCRIPTION:${escapeText(`${s.kind === "training" ? "Training" : "Role"}: ${s.role}\n${pending ? "Accept or decline: " : "Details and changes: "}https://eccp.empowrcic.org/my-shifts`)}`,
      `STATUS:${cancelled ? "CANCELLED" : pending ? "TENTATIVE" : "CONFIRMED"}`, "TRANSP:OPAQUE", "END:VEVENT");
  }
  return lines.concat("END:VCALENDAR").map(fold).join("\r\n") + "\r\n";
}
