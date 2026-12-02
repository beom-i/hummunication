import ICAL from "ical.js";
import type { CalendarEvent } from "./calendar";

const korea = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
function inKorea(date: Date) {
  const part = Object.fromEntries(korea.formatToParts(date).map(({ type, value }) => [type, value]));
  return { date: `${part.year}-${part.month}-${part.day}`, time: `${part.hour}:${part.minute}` };
}

// Expands the feed (RRULE, EXDATE, moved occurrences) into the events that touch one yyyy-MM month, in Korea time.
// shortcut: floating times (no TZID/Z) read as server time; Google always sends one, revisit for other feeds.
export function icalMonthEvents(ics: string, month: string): CalendarEvent[] {
  const root = new ICAL.Component(ICAL.parse(ics));
  for (const zone of root.getAllSubcomponents("vtimezone")) ICAL.TimezoneService.register(zone);
  const [year, monthNumber] = month.split("-").map(Number);
  const first = `${month}-01`;
  const last = `${month}-${String(new Date(year, monthNumber, 0).getDate()).padStart(2, "0")}`;
  const stop = Date.UTC(year, monthNumber, 1); // occurrences starting after this are next month in Korea too

  const all = root.getAllSubcomponents("vevent").map(component => new ICAL.Event(component));
  const masters = new Map(all.filter(event => !event.isRecurrenceException()).map(event => [event.uid, event]));
  for (const exception of all.filter(event => event.isRecurrenceException())) masters.get(exception.uid)?.relateException(exception);

  const events: CalendarEvent[] = [];
  const add = (uid: string, title: string, start: ICAL.Time, end: ICAL.Time) => {
    let date: string, endDate: string, time: string | undefined;
    if (start.isDate) {
      date = start.toString();
      const inclusive = end.clone();
      inclusive.adjust(-1, 0, 0, 0); // DTEND of an all-day event is the day after
      endDate = inclusive.toString();
    } else {
      ({ date, time } = inKorea(start.toJSDate()));
      endDate = inKorea(new Date(end.toJSDate().getTime() - 1)).date;
    }
    if (endDate < date) endDate = date;
    if (date > last || endDate < first) return;
    events.push({ id: `${uid}-${start.toString()}`, kind: "work", title: title || "(제목 없음)", date, ...(endDate > date && { endDate }), ...(time && { time }) });
  };

  for (const event of masters.values()) {
    if (!event.isRecurring()) { add(event.uid, event.summary, event.startDate, event.endDate); continue; }
    const occurrences = event.iterator();
    for (let next = occurrences.next(), count = 0; next && count < 5000; next = occurrences.next(), count++) {
      const occurrence = event.getOccurrenceDetails(next);
      if (next.toJSDate().getTime() >= stop) break; // by original time, so one occurrence moved far ahead does not end the month early
      add(event.uid, occurrence.item.summary, occurrence.startDate, occurrence.endDate);
    }
  }
  return events;
}
