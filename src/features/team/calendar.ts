import { getDaysInMonth } from "date-fns";

// Read-only schedule shown above the roster: work events come from the team calendar, birthdays from team_member.
export type CalendarEvent = {
  id: string;
  kind: "work" | "birthday";
  title: string;
  date: string; // yyyy-MM-dd
  endDate?: string; // inclusive, for multi-day events
  time?: string; // HH:mm; all-day when absent
};

export const calendarMonthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

// Each member's birthday on the given yyyy-MM month; 2/29 falls on 2/28 in non-leap years.
export function birthdayEvents(members: { id: string; name: string; birthday: string }[], month: string): CalendarEvent[] {
  const [year, monthNumber] = month.split("-").map(Number);
  const days = getDaysInMonth(new Date(year, monthNumber - 1));
  return members.flatMap(member => {
    if (!member.birthday || Number(member.birthday.slice(5, 7)) !== monthNumber) return [];
    const day = Math.min(Number(member.birthday.slice(8, 10)), days);
    return [{ id: `birthday-${member.id}`, kind: "birthday" as const, title: `${member.name} 생일`, date: `${month}-${String(day).padStart(2, "0")}` }];
  });
}
