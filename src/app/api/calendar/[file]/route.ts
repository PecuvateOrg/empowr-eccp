import { efn } from "@/lib/efn-client";
import { londonDate } from "@/lib/efn-staffing";
import { calendarFeedEnabled, parseFeedFile } from "@/lib/calendar-feed-rules";
import { coachForFeedToken } from "@/lib/calendar-feed";
import { formatShiftCalendar, type FeedShift } from "@/lib/staffing-calendar";

export const dynamic = "force-dynamic";

const plain = (text: string, status: number) =>
  new Response(text, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

// GET /api/calendar/<token>.ics — a coach's accepted and pending (tentative) shifts, for Google, Apple or Outlook to subscribe to.
// The token is the only credential (calendar apps cannot sign in). Never log the URL or the body.
// If EFN is down we answer 503, never an empty calendar: an empty feed would wipe the coach's shifts.
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  if (!calendarFeedEnabled()) return plain("Not found", 404);
  const token = parseFeedFile((await params).file);
  if (!token) return plain("Not found", 404);
  let coachId: string | null;
  try { coachId = await coachForFeedToken(token); } catch { return plain("Try again later", 503); }
  if (!coachId) return plain("Not found", 404);
  const r = await efn(`/shifts?from=${londonDate(-60)}`, { coachId });
  if (r.status >= 300 || !Array.isArray(r.data.shifts)) return plain("Try again later", 503);
  return new Response(formatShiftCalendar(r.data.shifts as FeedShift[]), {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="empowr-shifts.ics"',
      "Cache-Control": "private, max-age=900",
      "X-Robots-Tag": "noindex",
    },
  });
}
