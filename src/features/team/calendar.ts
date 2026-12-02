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

// Placeholder until the team calendar's private iCal address is connected.
export function mockWorkEvents(month: string): CalendarEvent[] {
  const [year, monthNumber] = month.split("-").map(Number);
  const days = getDaysInMonth(new Date(year, monthNumber - 1));
  const on = (day: number) => `${month}-${String(Math.min(day, days)).padStart(2, "0")}`;
  return [
    { id: "mock-1", kind: "work", title: "팀 회의", date: on(3), time: "19:30" },
    { id: "mock-2", kind: "work", title: "주보 원고 마감", date: on(5) },
    { id: "mock-3", kind: "work", title: "행사 촬영", date: on(10), endDate: on(11) },
    { id: "mock-4", kind: "work", title: "카드뉴스 업로드", date: on(13), time: "10:00" },
    { id: "mock-5", kind: "work", title: "팀 회의", date: on(17), time: "19:30" },
    { id: "mock-6", kind: "work", title: "주보 원고 마감", date: on(19) },
    { id: "mock-7", kind: "work", title: "예배 촬영", date: on(24), time: "18:00" },
    { id: "mock-8", kind: "work", title: "월말 정리", date: on(28) },
  ];
}
