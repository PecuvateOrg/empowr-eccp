export function BookingsCalendar() {
  const calendarId = process.env.ECCP_BOOKINGS_GOOGLE_CALENDAR_ID?.trim();
  if (!calendarId) return null;

  const calendar = new URL("https://calendar.google.com/calendar/embed");
  calendar.search = new URLSearchParams({ src: calendarId, ctz: "Europe/London", mode: "WEEK" }).toString();
  const url = calendar.toString();

  return <section className="mt-4 rounded-xl border border-border bg-card p-4" aria-labelledby="bookings-calendar-heading">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 id="bookings-calendar-heading" className="font-bold">Empowr Bookings Calendar</h2>
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-blue underline">
        Open calendar in a new tab
      </a>
    </div>
    <p className="mt-2 text-sm text-muted">
      Check booking times here before confirming a date. Sign in to the Google account that has access to Empowr Bookings.
    </p>
    <iframe src={url} title="Empowr Bookings Calendar" loading="lazy" referrerPolicy="no-referrer"
      className="mt-3 h-[32rem] w-full rounded-lg border border-border" />
  </section>;
}
