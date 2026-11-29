import "server-only";
import { getDb } from "./supabase";
import { newFeedToken } from "./calendar-feed-rules";

// eccp.coach_calendar_feeds: one secret link per coach (planning/sql/coach-calendar-feeds.sql).
// The token is a credential: never log it or a feed URL.

export const FEED_ORIGIN = "https://eccp.empowrcic.org";
export const feedUrl = (token: string) => `${FEED_ORIGIN}/api/calendar/${token}.ics`;

/** The coach's current token, or null if they have not made a link yet. */
export async function getFeedToken(coachId: string): Promise<string | null> {
  const { data, error } = await getDb().from("coach_calendar_feeds").select("token").eq("coach_id", coachId).maybeSingle();
  if (error) throw new Error("calendar feed lookup failed");
  return data?.token ?? null;
}

/** Makes the coach's link, or replaces it (old link stops working). */
export async function resetFeedToken(coachId: string): Promise<string> {
  const token = newFeedToken();
  const { error } = await getDb().from("coach_calendar_feeds")
    .upsert({ coach_id: coachId, token, rotated_at: new Date().toISOString() }, { onConflict: "coach_id" });
  if (error) throw new Error("calendar feed save failed");
  return token;
}

/** Whose link this is, or null. */
export async function coachForFeedToken(token: string): Promise<string | null> {
  const { data, error } = await getDb().from("coach_calendar_feeds").select("coach_id").eq("token", token).maybeSingle();
  if (error) throw new Error("calendar feed lookup failed");
  return data?.coach_id ?? null;
}
