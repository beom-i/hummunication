"use client";

import { useEffect, useMemo, useState } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from "date-fns";
import Image from "next/image";
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { reportServerError } from "@/features/auth/utils/report-server-error";
import { failure, type Result } from "@/lib/result";
import { loadMembers, loadWorkEvents } from "../actions";
import { birthdayEvents, type CalendarEvent } from "../calendar";
import type { Member } from "../schemas";

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

async function fetchWorkEvents(month: string): Promise<Result<CalendarEvent[]>> {
  try { return await loadWorkEvents(month); } catch { return failure("INTERNAL_ERROR", "업무 일정을 불러오지 못했어요. 연결을 확인해 주세요"); }
}

const onDay = (event: CalendarEvent, day: string) => event.date <= day && day <= (event.endDate ?? event.date);
// Birthdays first, then timed events in order (all-day sorts before timed).
const byTime = (a: CalendarEvent, b: CalendarEvent) => Number(b.kind === "birthday") - Number(a.kind === "birthday") || (a.time ?? "").localeCompare(b.time ?? "");
const shortDate = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;
function eventDetail(event: CalendarEvent) {
  if (event.kind === "birthday") return "생일";
  if (event.time) return event.time;
  return event.endDate ? `${shortDate(event.date)} ~ ${shortDate(event.endDate)}` : "하루 종일";
}

function EventChip({ event }: { event: CalendarEvent }) {
  const tone = event.kind === "birthday" ? "bg-home-brand/15 text-home-brand" : "bg-foreground/10 text-foreground";
  return <span className={`block truncate rounded px-1.5 py-px text-[11px] leading-4 font-semibold ${tone}`}>{event.time && <span className="mr-1 font-normal opacity-70">{event.time}</span>}{event.title}</span>;
}

export function TeamCalendar() {
  const [members, setMembers] = useState<Member[]>([]);
  useEffect(() => {
    let cancelled = false;
    // Birthdays are extra: if the roster fails to load the calendar still shows work events.
    void loadMembers().then(result => {
      if (cancelled) return;
      if (result.ok) setMembers(result.data); else reportServerError(result.error);
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [work, setWork] = useState<{ month: string; result: Result<CalendarEvent[]> } | null>(null);
  const key = format(month, "yyyy-MM");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let cancelled = false;
    void fetchWorkEvents(key).then(result => {
      if (cancelled) return;
      if (!result.ok) reportServerError(result.error);
      setWork({ month: key, result });
    });
    return () => { cancelled = true; };
  }, [key, reload]);

  const loaded = work?.month === key ? work.result : null;
  const events = useMemo(() => [...birthdayEvents(members, key), ...(loaded?.ok ? loaded.data : [])].sort(byTime), [members, key, loaded]);
  const days = eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) });
  const today = format(new Date(), "yyyy-MM-dd");
  const selectedEvents = events.filter(event => onDay(event, selected));
  const go = (next: Date) => { setMonth(startOfMonth(next)); setSelected(format(isSameMonth(next, new Date()) ? new Date() : startOfMonth(next), "yyyy-MM-dd")); };

  return <main className="min-w-0 flex-1 px-[51px] pt-20 pb-12 max-md:px-6"><section aria-labelledby="team-calendar-heading" className="home-heading-motion w-full max-w-[1076px]">
    <div className="flex h-9 items-center gap-1">
      <Image src="/images/home/nav-calendar.png" alt="" width={36} height={36} />
      <h1 id="team-calendar-heading" className="text-xl leading-[normal] font-extrabold tracking-[-1.2px]">일정</h1>
      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon-sm" className="hover:bg-card/10" aria-label="이전 달" onClick={() => go(addMonths(month, -1))}><ChevronLeft /></Button>
        <p className="min-w-[96px] text-center text-sm font-bold tabular-nums" aria-live="polite">{format(month, "yyyy년 M월")}</p>
        <Button variant="ghost" size="icon-sm" className="hover:bg-card/10" aria-label="다음 달" onClick={() => go(addMonths(month, 1))}><ChevronRight /></Button>
        <Button variant="ghost" size="sm" className="px-3 hover:bg-card/10" disabled={isSameMonth(month, new Date())} onClick={() => go(new Date())}>오늘</Button>
        <Button variant="ghost" size="icon-sm" className="hover:bg-card/10" aria-label="새로고침" disabled={!loaded} onClick={() => { setWork(null); setReload(count => count + 1); }}><RotateCw className={loaded ? "" : "animate-spin motion-reduce:animate-none"} /></Button>
      </div>
    </div>
    {loaded && !loaded.ok && <p className="mt-2 text-sm text-destructive">{loaded.error.message}</p>}
    <div className="mt-[18px] grid gap-[18px] lg:grid-cols-[minmax(0,1fr)_260px]">
      <div className="overflow-hidden rounded-[10px] border border-bulletin-border" aria-busy={!loaded}>
        <div className="grid grid-cols-7 border-b border-bulletin-border text-center text-xs text-muted-foreground">
          {weekdays.map(day => <span key={day} className="py-2">{day}</span>)}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day, index) => {
            const date = format(day, "yyyy-MM-dd");
            const inMonth = isSameMonth(day, month);
            const dayEvents = inMonth ? events.filter(event => onDay(event, date)) : [];
            const label = `${format(day, "M월 d일")}${dayEvents.length ? `, 일정 ${dayEvents.length}개` : ""}`;
            return <button key={date} type="button" disabled={!inMonth} aria-label={label} aria-pressed={selected === date} onClick={() => setSelected(date)} className={`flex min-h-[92px] min-w-0 flex-col gap-1 border-bulletin-border p-1.5 text-left outline-none focus-visible:bg-foreground/5 max-md:min-h-[56px] ${index % 7 ? "border-l" : ""} ${index >= 7 ? "border-t" : ""} ${inMonth ? "cursor-pointer hover:bg-foreground/5" : "opacity-30"} ${selected === date ? "bg-foreground/[0.07]" : ""}`}>
              <span className={`flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${date === today ? "bg-home-brand font-bold text-background" : ""}`}>{format(day, "d")}</span>
              <span className="flex min-w-0 flex-col gap-0.5 max-md:hidden">
                {dayEvents.slice(0, 2).map(event => <EventChip key={event.id} event={event} />)}
                {dayEvents.length > 2 && <span className="px-1.5 text-[11px] text-muted-foreground">+{dayEvents.length - 2}개</span>}
              </span>
              {dayEvents.length > 0 && <span className="flex gap-0.5 md:hidden" aria-hidden="true">{dayEvents.slice(0, 3).map(event => <span key={event.id} className={`size-1.5 rounded-full ${event.kind === "birthday" ? "bg-home-brand" : "bg-foreground/60"}`} />)}</span>}
            </button>;
          })}
        </div>
      </div>
      <div className="rounded-[10px] border border-bulletin-border p-[18px]" aria-live="polite">
        <h3 className="text-sm font-bold">{format(new Date(`${selected}T00:00`), "M월 d일")} 일정</h3>
        {!selectedEvents.length && <p className="mt-3 text-sm text-muted-foreground">일정이 없어요.</p>}
        <ul className="mt-3 flex flex-col gap-2">
          {selectedEvents.map(event => <li key={event.id} className="flex items-start gap-2 text-sm">
            <span className={`mt-1.5 size-2 shrink-0 rounded-full ${event.kind === "birthday" ? "bg-home-brand" : "bg-foreground/60"}`} aria-hidden="true" />
            <span className="min-w-0"><span className="block font-semibold">{event.title}</span><span className="block text-xs text-muted-foreground">{eventDetail(event)}</span></span>
          </li>)}
        </ul>
      </div>
    </div>
  </section></main>;
}
