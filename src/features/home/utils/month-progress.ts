import { bulletinTitle } from "@/features/bulletins/utils/format";

export type SundayStatus = { date: string; label: string; status: "published" | "upcoming" | "missed"; detail: string };

// Every Sunday of a yyyy-MM month with its bulletin state; today is a Korean yyyy-MM-dd.
export function monthSundays(month: string, published: Set<string>, today: string): SundayStatus[] {
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, monthNumber - 1, 1));
  first.setUTCDate(1 + (7 - first.getUTCDay()) % 7);
  const sundays: SundayStatus[] = [];
  for (const day = first; day.getUTCMonth() === monthNumber - 1; day.setUTCDate(day.getUTCDate() + 7)) {
    const date = day.toISOString().slice(0, 10);
    const label = bulletinTitle(date).replace(/^\d+월 /, "");
    if (published.has(date)) sundays.push({ date, label, status: "published", detail: `${monthNumber}/${day.getUTCDate()}` });
    else if (date >= today) {
      const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
      sundays.push({ date, label, status: "upcoming", detail: days ? `D-${days}` : "D-DAY" });
    } else sundays.push({ date, label, status: "missed", detail: "미발행" });
  }
  return sundays;
}

export const koreaToday = (now = new Date()) => new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
