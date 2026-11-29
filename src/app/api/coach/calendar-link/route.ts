import { NextResponse } from "next/server";
import { getCurrentCoach } from "@/lib/auth";
import { trustedMessagingOrigin } from "@/lib/messaging-write";
import { calendarFeedEnabled } from "@/lib/calendar-feed-rules";
import { feedUrl, resetFeedToken } from "@/lib/calendar-feed";

const reply = (body: unknown, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

// POST /api/coach/calendar-link — make the signed-in coach's calendar link, or replace it
// (the old link stops working). The coach is always the session, never the request body.
export async function POST(request: Request) {
  if (!calendarFeedEnabled()) return reply({ error: "Not found" }, 404);
  if (!trustedMessagingOrigin(request)) return reply({ error: "Invalid request origin" }, 403);
  const coach = await getCurrentCoach();
  if (!coach) return reply({ error: "Please sign in again." }, 401);
  try {
    return reply({ url: feedUrl(await resetFeedToken(coach.id)) }, 200);
  } catch {
    return reply({ error: "Couldn't make your calendar link. Try again." }, 503);
  }
}
