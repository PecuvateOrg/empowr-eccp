import { test } from "node:test";
import assert from "node:assert/strict";
import { formatShiftCalendar, type FeedShift } from "./staffing-calendar";
import { calendarFeedEnabled, parseFeedFile } from "./calendar-feed-rules";

const base: FeedShift = { id: "a1", kind: "shift", role: "Head Coach", title: "Club, Monday; late", startsAt: "2027-01-11T15:30:00Z",
  endsAt: "2027-01-11T16:30:00Z", venue: { name: "Hall", address: null, postcode: "AB1 2CD" }, sessionStatus: "scheduled", response: "accepted" };
const now = new Date("2026-12-01T00:00:00Z");

test("accepted and pending shifts, not declined, with escaped text and UTC times", () => {
  const ics = formatShiftCalendar([base, { ...base, id: "p", response: "pending" }, { ...base, id: "d", response: "declined" }], now);
  assert.equal((ics.match(/BEGIN:VEVENT/g) ?? []).length, 2);
  assert.doesNotMatch(ics, /UID:d@/);
  assert.match(ics, /UID:a1@eccp\.empowrcic\.org/);
  assert.match(ics, /SUMMARY:Club\\, Monday\\; late/);
  assert.match(ics, /DTSTART:20270111T153000Z/);
  assert.match(ics, /LOCATION:Hall\\, AB1 2CD/);
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
});

test("a pending shift is tentative and says it needs a reply", () => {
  const ics = formatShiftCalendar([{ ...base, response: "pending" }], now);
  assert.match(ics, /STATUS:TENTATIVE/);
  assert.match(ics, /SUMMARY:Awaiting your reply: /);
  assert.match(ics, /Accept or decline: https/);
});

test("a cancelled session stays in the feed marked cancelled", () => {
  const ics = formatShiftCalendar([{ ...base, sessionStatus: "cancelled" }], now);
  assert.match(ics, /STATUS:CANCELLED/);
  assert.match(ics, /SUMMARY:Cancelled: /);
});

test("bad or duplicate shifts are skipped, not fatal", () => {
  const ics = formatShiftCalendar([base, base, { ...base, id: "x y" }, { ...base, id: "b", endsAt: base.startsAt }], now);
  assert.equal((ics.match(/BEGIN:VEVENT/g) ?? []).length, 1);
});

test("long lines fold at 75 bytes", () => {
  const ics = formatShiftCalendar([{ ...base, title: "é".repeat(60) }], now);
  for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75);
});

test("feed is off unless the flag is exactly 'true' and shift screens are on", () => {
  assert.equal(calendarFeedEnabled({ ECCP_CALENDAR_FEED_ENABLED: "true" }), false);
  assert.equal(calendarFeedEnabled({ ECCP_SHIFTS_ENABLED: "true", ECCP_CALENDAR_FEED_ENABLED: "1" }), false);
  assert.equal(calendarFeedEnabled({ ECCP_SHIFTS_ENABLED: "true", ECCP_CALENDAR_FEED_ENABLED: "true" }), true);
});

test("only a well-formed token.ics is accepted", () => {
  const t = "A".repeat(43);
  assert.equal(parseFeedFile(`${t}.ics`), t);
  assert.equal(parseFeedFile(t), null);
  assert.equal(parseFeedFile("short.ics"), null);
  assert.equal(parseFeedFile(`${t.slice(1)}%.ics`), null);
});
