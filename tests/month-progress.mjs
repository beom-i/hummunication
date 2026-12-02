import assert from "node:assert/strict";
import { koreaToday, monthSundays } from "../src/features/home/utils/month-progress.ts";

const november = monthSundays("2026-11", new Set(["2026-11-08", "2026-11-15", "2026-11-22"]), "2026-11-25");
assert.deepEqual(november.map(({ date, status, detail }) => [date, status, detail]), [
  ["2026-11-01", "missed", "미발행"],
  ["2026-11-08", "published", "11/8"],
  ["2026-11-15", "published", "11/15"],
  ["2026-11-22", "published", "11/22"],
  ["2026-11-29", "upcoming", "D-4"],
]);
assert.equal(november[1].label, "둘째주 주보");
assert.equal(monthSundays("2026-11", new Set(), "2026-11-29")[4].detail, "D-DAY");
assert.equal(monthSundays("2027-02", new Set(), "2026-01-01").length, 4);
assert.equal(koreaToday(new Date("2026-11-30T15:30:00Z")), "2026-12-01");
console.log("PASS: month Sundays mark published, upcoming D-day and missed weeks in Korea time");
