// Pure rules for the coach calendar link (kept apart from the database code so tests can import them).
import { shiftScreensEnabled } from "./efn-staffing";

export const calendarFeedEnabled = (env: Record<string, string | undefined> = process.env) =>
  shiftScreensEnabled(env) && env.ECCP_CALENDAR_FEED_ENABLED === "true";

/** "<43-char base64url token>.ics" → token, anything else → null. */
export function parseFeedFile(file: string): string | null {
  const m = /^([A-Za-z0-9_-]{43})\.ics$/.exec(file);
  return m ? m[1] : null;
}

/** 32 random bytes, base64url (43 characters). */
export function newFeedToken(): string {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString("base64url");
}
