import Image from "next/image";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import "@/features/home/components/home-motion.css";

// Mockup only: placeholder people until team accounts are listed from the server.
const members = [
  { name: "김하늘", role: "팀장", email: "leader@example.com", duties: ["주보 검수", "일정 관리"] },
  { name: "이서준", role: "디자인", email: "design@example.com", duties: ["주보 표지", "설교 정리"] },
  { name: "박지우", role: "카드뉴스", email: "cardnews@example.com", duties: ["새가족 문답", "파송자"] },
  { name: "최민서", role: "사진", email: "photo@example.com", duties: ["단체 사진", "예배 스케치"] },
  { name: "정예린", role: "영상", email: "video@example.com", duties: ["광고 영상"] },
  { name: "한도윤", role: "기획", email: "plan@example.com", duties: ["강단 라인업", "광고 문구"] },
];

export function TeamMembers() {
  return (
    <main className="min-w-0 flex-1 px-[51px] pt-20 pb-12 max-md:px-6">
      <section aria-labelledby="team-heading" className="w-full max-w-[1076px]">
        <div className="home-heading-motion flex h-9 items-center gap-1">
          <Image src="/images/home/nav-team.png" alt="" width={36} height={36} />
          <h1 id="team-heading" className="text-xl leading-[normal] font-extrabold tracking-[-1.2px]">팀원</h1>
          <span className="ml-2 text-sm tracking-[-0.42px] text-muted-foreground">27 커뮤팀 · {members.length}명</span>
        </div>
        <p className="mt-2 text-sm tracking-[-0.42px] text-muted-foreground">예시 데이터예요. 실제 팀원 목록은 계정 연결 후 보여 드릴게요.</p>
        <ul className="home-heading-motion mt-[21px] grid grid-cols-[repeat(4,minmax(0,252px))] gap-[18px] max-lg:grid-cols-2 max-sm:grid-cols-1">
          {members.map(member => (
            <li key={member.email}>
              <Card className="h-full gap-0 rounded-[10px] border border-bulletin-border bg-background p-[18px] shadow-none ring-0">
                <div className="flex items-center gap-3">
                  <Avatar className="size-11"><AvatarFallback className="bg-home-brand text-base font-extrabold text-primary">{member.name.slice(1, 2)}</AvatarFallback></Avatar>
                  <div className="min-w-0">
                    <h2 className="text-lg leading-6 font-extrabold tracking-[-0.54px]">{member.name}</h2>
                    <p className="truncate text-sm leading-[17px] tracking-[-0.42px] text-muted-foreground">{member.email}</p>
                  </div>
                </div>
                <Badge variant="secondary" className="mt-4 w-fit">{member.role}</Badge>
                <p className="mt-3 text-sm leading-5 tracking-[-0.42px] text-muted-foreground">담당 · {member.duties.join(", ")}</p>
              </Card>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
