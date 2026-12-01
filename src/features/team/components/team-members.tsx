import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import "@/features/home/components/home-motion.css";

// Mockup only: placeholder people until team accounts are listed from the server.
type Member = { name: string; role: string; email: string; duties: string[]; photo?: string };
const teams: { name: string; summary: string; members: Member[] }[] = [
  { name: "커뮤니케이션팀", summary: "주보와 카드뉴스, 광고 영상을 만들어요.", members: [
    { name: "김하늘", role: "팀장", email: "leader@example.com", duties: ["주보 검수", "일정 관리"] },
    { name: "이서준", role: "디자인", email: "design@example.com", duties: ["주보 표지", "설교 정리"] },
    { name: "박지우", role: "카드뉴스", email: "cardnews@example.com", duties: ["새가족 문답", "파송자"] },
    { name: "정예린", role: "영상", email: "video@example.com", duties: ["광고 영상", "강단 라인업"] },
  ] },
  { name: "기자팀", summary: "예배와 행사를 취재하고 사진과 글로 남겨요.", members: [
    { name: "최민서", role: "팀장", email: "press@example.com", duties: ["취재 배정", "기사 검수"] },
    { name: "한도윤", role: "사진", email: "photo@example.com", duties: ["단체 사진", "예배 스케치"] },
    { name: "윤채원", role: "취재", email: "reporter@example.com", duties: ["행사 인터뷰"] },
    { name: "오시우", role: "글", email: "writer@example.com", duties: ["광고 문구", "소식 정리"] },
  ] },
];
const total = teams.reduce((sum, team) => sum + team.members.length, 0);

export function TeamMembers() {
  return (
    <main className="min-w-0 flex-1 px-[51px] pt-20 pb-12 max-md:px-6">
      <section aria-labelledby="team-heading" className="w-full max-w-[1076px]">
        <div className="home-heading-motion flex h-9 items-center gap-1">
          <Image src="/images/home/nav-team.png" alt="" width={36} height={36} />
          <h1 id="team-heading" className="text-xl leading-[normal] font-extrabold tracking-[-1.2px]">팀원</h1>
          <span className="ml-2 text-sm tracking-[-0.42px] text-muted-foreground">27 커뮤팀 · {total}명</span>
        </div>
        <p className="mt-2 text-sm tracking-[-0.42px] text-muted-foreground">예시 데이터예요. 실제 팀원 목록은 계정 연결 후 보여 드릴게요.</p>
        {teams.map(team => (
          <section key={team.name} aria-labelledby={`team-${team.name}`} className="home-heading-motion mt-10">
            <div className="flex items-baseline gap-2 border-b border-bulletin-border pb-3">
              <h2 id={`team-${team.name}`} className="text-lg font-extrabold tracking-[-0.54px]">{team.name}</h2>
              <span className="text-sm font-bold text-home-brand">{team.members.length}</span>
              <p className="ml-auto text-sm tracking-[-0.42px] text-muted-foreground max-sm:hidden">{team.summary}</p>
            </div>
            <ul className="mt-[18px] grid grid-cols-4 gap-[18px] max-lg:grid-cols-2 max-sm:grid-cols-1">
              {team.members.map(member => (
                <li key={member.email}>
                  <Card className="relative isolate h-full gap-0 overflow-hidden rounded-[10px] border border-bulletin-border bg-background p-[18px] shadow-none ring-0">
                    {/* Photo slot: shows member.photo once real profiles exist, a placeholder until then. */}
                    <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-dashed border-bulletin-border bg-muted/40">
                      {member.photo
                        ? <Image src={member.photo} alt={`${member.name} 사진`} fill sizes="252px" className="object-cover" />
                        : <div className="flex h-full flex-col items-center justify-center gap-1 text-xs tracking-[-0.36px] text-muted-foreground"><Image src="/images/home/nav-team.png" alt="" width={36} height={36} className="opacity-60" />프로필 사진</div>}
                      <Badge variant="secondary" className="absolute top-2 right-2">{member.role}</Badge>
                    </div>
                    <h3 className="mt-4 text-[22px] leading-7 font-extrabold tracking-[-0.66px]">{member.name}</h3>
                    <p className="truncate text-sm leading-[17px] tracking-[-0.42px] text-muted-foreground">{member.email}</p>
                    <p className="mt-4 text-sm leading-5 tracking-[-0.42px]">{member.duties.join(" · ")}</p>
                    <Image src="/images/templates/bulletin-glow.svg" alt="" width={270} height={252} className="pointer-events-none absolute -bottom-[180px] left-1/2 -z-10 max-w-none -translate-x-1/2" />
                  </Card>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>
    </main>
  );
}
