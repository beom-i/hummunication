import assert from "node:assert/strict";
import { icalMonthEvents } from "../src/features/team/ical-events.ts";

// Google-style feed: weekly meeting with one skipped and one moved week, an all-day trip, and a UTC event that is the next day in Korea.
const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Google Inc//Google Calendar 70.9054//EN
BEGIN:VTIMEZONE
TZID:Asia/Seoul
BEGIN:STANDARD
TZOFFSETFROM:+0900
TZOFFSETTO:+0900
TZNAME:KST
DTSTART:19700101T000000
END:STANDARD
END:VTIMEZONE
BEGIN:VEVENT
UID:meeting@example.com
DTSTART;TZID=Asia/Seoul:20261103T193000
DTEND;TZID=Asia/Seoul:20261103T210000
RRULE:FREQ=WEEKLY;BYDAY=TU
EXDATE;TZID=Asia/Seoul:20261208T193000
SUMMARY:팀 회의
END:VEVENT
BEGIN:VEVENT
UID:meeting@example.com
RECURRENCE-ID;TZID=Asia/Seoul:20261215T193000
DTSTART;TZID=Asia/Seoul:20261216T200000
DTEND;TZID=Asia/Seoul:20261216T210000
SUMMARY:팀 회의 (수요일로 변경)
END:VEVENT
BEGIN:VEVENT
UID:trip@example.com
DTSTART;VALUE=DATE:20261230
DTEND;VALUE=DATE:20270102
SUMMARY:수련회
END:VEVENT
BEGIN:VEVENT
UID:late@example.com
DTSTART:20261130T160000Z
DTEND:20261130T170000Z
SUMMARY:자정 넘어 촬영
END:VEVENT
END:VCALENDAR`.replaceAll("\n", "\r\n");

const december = icalMonthEvents(ics, "2026-12").map(({ title, date, endDate, time }) => ({ title, date, endDate, time })).sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
assert.deepEqual(december, [
  { title: "자정 넘어 촬영", date: "2026-12-01", endDate: undefined, time: "01:00" },
  { title: "팀 회의", date: "2026-12-01", endDate: undefined, time: "19:30" },
  { title: "팀 회의 (수요일로 변경)", date: "2026-12-16", endDate: undefined, time: "20:00" },
  { title: "팀 회의", date: "2026-12-22", endDate: undefined, time: "19:30" },
  { title: "팀 회의", date: "2026-12-29", endDate: undefined, time: "19:30" },
  { title: "수련회", date: "2026-12-30", endDate: "2027-01-01", time: undefined },
]);
const january = icalMonthEvents(ics, "2027-01");
assert.ok(january.some(event => event.title === "수련회" && event.endDate === "2027-01-01"), "multi-day event shows in the month it ends");
assert.equal(january.filter(event => event.title === "팀 회의").length, 4);
assert.equal(icalMonthEvents(ics, "2026-10").length, 0);
console.log("PASS: weekly RRULE, EXDATE, moved occurrence, all-day range, UTC → Korea date, month filtering");
