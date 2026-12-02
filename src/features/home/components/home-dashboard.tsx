"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { loadWeeklyList } from "@/features/weekly/actions";
import { upcomingPublishDates } from "@/features/weekly/utils/publish-dates";
import { reportServerError } from "@/features/auth/utils/report-server-error";
import { bulletinHref, bulletinTitle } from "@/features/bulletins/utils/format";
import { koreaToday, monthSundays } from "../utils/month-progress";
import "./home-motion.css";

const asset = "/images/home/";
const ringRadius = 62;
const ringLength = 2 * Math.PI * ringRadius;

type BulletinPreview = { id: string; month: string; week: string; publishedAt: string };

function MonthPicker({ month, today, onChange }: { month: string; today: string; onChange: (month: string) => void }) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(Number(month.slice(0, 4)));
  const thisYear = Number(today.slice(0, 4));
  return <Popover open={open} onOpenChange={next => { setOpen(next); if (next) setYear(Number(month.slice(0, 4))); }}>
    <PopoverTrigger asChild>
      <button type="button" className="press-spring press-spring-sm flex h-[34px] items-center gap-2 rounded-xl border border-bulletin-border bg-panel px-3 text-[13px] font-bold data-[state=open]:bg-muted" aria-label={`${Number(month.slice(0, 4))}년 ${Number(month.slice(5))}월, 다른 달 고르기`}>
        <CalendarDays className="size-[15px] text-muted-foreground" aria-hidden="true" />
        {Number(month.slice(0, 4))}년 {Number(month.slice(5))}월
        <ChevronDown className="size-3.5 transition-transform duration-200 in-data-[state=open]:rotate-180" aria-hidden="true" />
      </button>
    </PopoverTrigger>
    <PopoverContent align="end" className="home-popover w-[312px] rounded-2xl border-bulletin-border bg-panel p-4">
      <div className="flex items-center justify-between px-0.5 pb-3">
        <b className="text-base font-extrabold tracking-[-0.4px]">{year}년</b>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon-sm" className="hover:bg-muted" aria-label="이전 해" onClick={() => setYear(year - 1)}><ChevronLeft /></Button>
          <Button variant="ghost" size="icon-sm" className="hover:bg-muted" aria-label="다음 해" disabled={year >= thisYear} onClick={() => setYear(year + 1)}><ChevronRight /></Button>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: 12 }, (_, index) => {
          const value = `${year}-${String(index + 1).padStart(2, "0")}`;
          const selected = value === month;
          return <button key={value} type="button" disabled={value > today.slice(0, 7)} aria-pressed={selected} onClick={() => { onChange(value); setOpen(false); }}
            className={`press-spring press-spring-sm h-12 rounded-xl text-sm font-bold transition-colors disabled:pointer-events-none disabled:opacity-25 ${selected ? "bg-foreground text-background" : "text-foreground/70 hover:bg-muted hover:text-foreground"}`}>{index + 1}월</button>;
        })}
      </div>
    </PopoverContent>
  </Popover>;
}

function MonthProgress({ month, published, today, loading }: { month: string; published: Set<string>; today: string; loading: boolean }) {
  const sundays = monthSundays(month, published, today);
  const done = sundays.filter(sunday => sunday.status === "published").length;
  const monthNumber = Number(month.slice(5));
  return <div className="home-hero-motion flex h-[300px] min-w-0 flex-1 flex-col rounded-3xl border border-bulletin-border bg-panel px-[34px] py-[30px] max-md:h-auto max-md:px-6">
    <h3 className="text-[22px] font-extrabold tracking-[-0.8px]">{monthNumber}월 주보</h3>
    {loading ? <Skeleton className="mt-6 h-[150px] w-full rounded-2xl motion-reduce:animate-none" /> :
      <div key={month} className="flex flex-1 items-center justify-center gap-11 max-md:mt-5 max-md:flex-col max-md:gap-6">
        <div className="relative size-[150px] shrink-0">
          <svg viewBox="0 0 150 150" className="size-full -rotate-90" aria-hidden="true">
            <circle cx="75" cy="75" r={ringRadius} fill="none" strokeWidth="12" className="stroke-muted" />
            {done > 0 && <circle cx="75" cy="75" r={ringRadius} fill="none" strokeWidth="12" strokeLinecap="round" className="month-ring-fill stroke-home-brand" style={{ "--c": ringLength, "--o": ringLength * (1 - done / sundays.length) } as React.CSSProperties} />}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <b className="text-[34px] leading-none font-extrabold tracking-[-1.4px]" aria-hidden="true"><span className="month-ring-count" style={{ "--n": done } as React.CSSProperties} />/{sundays.length}</b>
            <span className="sr-only">{sundays.length}번 중 {done}번 발행</span>
            <small className="mt-1.5 text-xs font-bold text-muted-foreground">{monthNumber}월 발행</small>
          </div>
        </div>
        <ul className="w-full max-w-[260px]">
          {sundays.map((sunday, index) => <li key={sunday.date} className="month-row flex h-9 items-center gap-2.5 border-b border-bulletin-border text-sm font-bold last:border-0" style={{ "--i": index } as React.CSSProperties}>
            <i className={`size-2 rounded-full ${sunday.status === "published" ? "bg-home-brand" : "border-[1.5px] border-dashed border-muted-foreground"}`} aria-hidden="true" />
            {sunday.label}
            <span className={`ml-auto text-xs ${sunday.status === "upcoming" ? "font-extrabold text-home-brand" : "font-semibold text-muted-foreground"}`}>{sunday.detail}</span>
          </li>)}
        </ul>
      </div>}
  </div>;
}

export function HomeDashboard({ onCreate }: { onCreate: () => void }) {
  const [bulletins, setBulletins] = useState<BulletinPreview[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const today = koreaToday();
  const [month, setMonth] = useState(today.slice(0, 7));
  const nextSunday = upcomingPublishDates()[1];
  const loading = bulletins === null && !loadError;

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const result = await loadWeeklyList();
        if (cancelled) return;
        if (!result.ok) { setLoadError(result.error.message); reportServerError(result.error); return; }
        const dates = result.data.map(record => record.date);
        setBulletins(dates.map(id => {
          const [monthLabel, week] = bulletinTitle(id).replace(" 주보", "").split(" ");
          return { id, month: monthLabel, week, publishedAt: `${Number(id.slice(5, 7))}/${Number(id.slice(-2))}` };
        }));
      } catch {
        if (!cancelled) { const message = "주보를 불러오지 못했어요. 연결을 확인해 주세요"; setLoadError(message); toast.error(message); }
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  const shown = showAll ? bulletins ?? [] : (bulletins ?? []).filter(bulletin => bulletin.id.startsWith(month));
  return (
    <main className="min-w-0 flex-1 px-[51px] pt-12 pb-12 max-md:px-6 max-md:pt-16">
      <div className="w-full max-w-[1076px]">
        <div className="home-heading-motion flex items-center justify-between gap-3">
          <h1 className="text-[28px] font-extrabold tracking-[-1.4px]">커뮤 대시보드</h1>
          <MonthPicker month={month} today={today} onChange={value => { setMonth(value); setShowAll(false); }} />
        </div>
        <section aria-labelledby="automation-heading" className="mt-8">
          <div className="home-heading-motion flex h-9 items-center gap-1">
            <Image src={`${asset}nav-card-news.png`} alt="" width={36} height={36} />
            <h2 id="automation-heading" className="text-xl leading-[normal] font-extrabold tracking-[-1.2px]">커뮤 자동화 도구</h2>
          </div>
          <div className="mt-5 flex gap-[18px] max-lg:flex-col">
            <button type="button" onClick={onCreate} aria-label="이번 주 라인업 만들기" className="lineup-card home-hero-motion relative flex flex-col h-[300px] w-[522px] shrink-0 overflow-hidden rounded-3xl border border-bulletin-border bg-panel text-left max-lg:w-full max-lg:max-w-[522px] max-md:h-[260px]">
              <Image src={`${asset}rock.png`} alt="" width={519} height={799} sizes="420px" priority className="pointer-events-none absolute top-[4%] left-[52%] w-[78%] max-w-none opacity-60" />
              <span className="relative block px-[34px] pt-[34px] text-[26px] leading-[1.42] font-extrabold tracking-[-1.3px] text-hero-foreground [text-shadow:0_2px_18px_rgb(0_0_0/55%)] max-md:px-6 max-md:pt-7 max-md:text-[22px]">
                {Number(nextSunday.slice(5, 7))}월 {Number(nextSunday.slice(8))}일 주일,<br /><em className="text-home-brand not-italic">라인업 공지</em>를 준비할 차례예요
              </span>
              <span className="lineup-go absolute right-[29px] bottom-[25px] flex size-12 items-center justify-center rounded-full bg-hero-action backdrop-blur-md">
                <Image src={`${asset}hero-arrow.svg`} alt="" width={24} height={24} className="-rotate-90" />
              </span>
            </button>
            <MonthProgress month={month} published={new Set(bulletins?.map(bulletin => bulletin.id))} today={today} loading={loading} />
          </div>
        </section>
        <section aria-labelledby="recent-heading" aria-busy={loading} className="mt-[52px]">
          <div className="home-heading-motion flex h-9 items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <Image src={`${asset}document.png`} alt="" width={36} height={36} />
              <h2 id="recent-heading" className="text-xl leading-[normal] font-extrabold tracking-[-1.2px]">최근 만든 주보</h2>
            </div>
            <Button variant="ghost" size="sm" disabled={loading || !!loadError || !bulletins?.length} className="press-spring press-spring-sm px-3 tracking-[-0.84px] hover:bg-card/10" onClick={() => setShowAll(value => !value)}>{showAll ? "이 달만 보기" : "전체 보기 →"}</Button>
          </div>
          {loading && <p role="status" className="sr-only">최근 주보를 불러오는 중이에요</p>}
          {loadError && <p role="alert" className="mt-5 text-sm text-muted-foreground">{loadError}</p>}
          {!loading && !loadError && bulletins?.length === 0 && <p className="mt-5 text-sm text-muted-foreground">저장된 주보가 없어요. 첫 주보를 만들어 주세요.</p>}
          {!loading && !loadError && !!bulletins?.length && !shown.length && <p className="mt-5 text-sm text-muted-foreground">{Number(month.slice(5))}월에 만든 주보가 없어요.</p>}
          <div className="home-heading-motion mt-[21px] grid grid-cols-[repeat(4,minmax(0,252px))] gap-[18px] max-lg:grid-cols-2 max-sm:grid-cols-1">
            {loading ? Array.from({ length: 4 }, (_, index) => <div key={index} aria-hidden="true" className="relative h-[164px] w-full rounded-2xl border border-bulletin-border p-[18px]">
              <Skeleton className="h-3 w-14 motion-reduce:animate-none" />
              <Skeleton className="mt-3 h-6 w-12 motion-reduce:animate-none" />
              <Skeleton className="mt-1 h-6 w-24 motion-reduce:animate-none" />
              <Skeleton className="absolute right-3 bottom-3 size-10 rounded-full motion-reduce:animate-none" />
            </div>) : shown.map((bulletin) => (
              <Card key={bulletin.id} data-bulletin-id={bulletin.id} className="bulletin-card home-bulletin-card press-spring relative isolate min-h-[164px] w-full self-start gap-0 overflow-visible rounded-2xl bg-transparent p-0 shadow-none ring-0">
                <div className="bulletin-surface relative overflow-hidden rounded-2xl border border-bulletin-border">
                  <div className="pointer-events-none relative flex h-[162px] items-start justify-between bg-panel px-[18px] pt-[18px] pb-4">
                    <Image src="/images/templates/bulletin-glow.svg" alt="" width={270} height={252} className="bulletin-glow pointer-events-none absolute top-[83px] left-1/2 max-w-none -translate-x-1/2" />
                    <div className="relative flex flex-col gap-1">
                      <p className="text-sm leading-[17px] tracking-[-0.42px] text-muted-foreground">{bulletin.publishedAt} 발행</p>
                      <h3 className="text-[22px] leading-[28px] font-extrabold tracking-[-0.66px]">{bulletin.month}<br />{bulletin.week} 주보</h3>
                    </div>
                    <span className="bulletin-arrow absolute right-3 bottom-3 flex size-10 shrink-0 items-center justify-center rounded-full bg-home-brand">
                      <Image src="/images/templates/bulletin-arrow.svg" alt="" width={20} height={20} className="-rotate-90" />
                    </span>
                  </div>
                  <Button asChild className="absolute inset-0 h-full w-full rounded-2xl border-0 bg-transparent p-0 hover:bg-transparent active:translate-y-0"><Link href={bulletinHref(bulletin.id)} aria-label={`${bulletin.month} ${bulletin.week} 주보 상세 보기`} /></Button>
                </div>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
