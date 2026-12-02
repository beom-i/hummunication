"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type MemberFormData, memberDefaultValues, memberSchema, teamNames } from "./schemas";
import "@/features/home/components/home-motion.css";

type Member = MemberFormData & { id: number };

// Mockup only: placeholder people kept in page state (not saved) until team accounts come from the server.
const sampleMembers: Member[] = ([
  ["커뮤니케이션팀", "김하늘", "팀장", "leader@example.com", "주보 검수, 일정 관리"],
  ["커뮤니케이션팀", "이서준", "디자인", "design@example.com", "주보 표지, 설교 정리"],
  ["커뮤니케이션팀", "박지우", "카드뉴스", "cardnews@example.com", "새가족 문답, 파송자"],
  ["커뮤니케이션팀", "정예린", "영상", "video@example.com", "광고 영상, 강단 라인업"],
  ["기자팀", "최민서", "팀장", "press@example.com", "취재 배정, 기사 검수"],
  ["기자팀", "한도윤", "사진", "photo@example.com", "단체 사진, 예배 스케치"],
  ["기자팀", "윤채원", "취재", "reporter@example.com", "행사 인터뷰"],
  ["기자팀", "오시우", "글", "writer@example.com", "광고 문구, 소식 정리"],
] as const).map(([team, name, role, email, duties], id) => ({ id, team, name, role, email, duties, photo: "" }));

function PhotoSlot({ photo, name, children }: { photo: string; name: string; children?: React.ReactNode }) {
  return <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-dashed border-bulletin-border bg-muted/40">
    {photo
      ? <Image src={photo} alt={`${name} 사진`} fill sizes="252px" className="object-cover" />
      : <div className="flex h-full flex-col items-center justify-center gap-1 text-xs tracking-[-0.36px] text-muted-foreground"><Image src="/images/home/nav-team.png" alt="" width={36} height={36} className="opacity-60" />프로필 사진</div>}
    {children}
  </div>;
}

function MemberDialog({ member, onClose, onSave }: { member: Member | "new" | null; onClose: () => void; onSave: (values: MemberFormData) => void }) {
  const { control, register, handleSubmit, reset, setValue, formState: { errors } } = useForm<MemberFormData>({ resolver: zodResolver(memberSchema), mode: "onTouched", defaultValues: memberDefaultValues });
  const [photo, name] = useWatch({ control, name: ["photo", "name"] });
  useEffect(() => { if (member) reset(member === "new" ? memberDefaultValues : member); }, [member, reset]);
  const isNew = member === "new";
  return <Dialog open={!!member} onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="weekly-popover max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl">
      <DialogHeader><DialogTitle>{isNew ? "팀원 추가" : "팀원 수정"}</DialogTitle><DialogDescription>{isNew ? "새 팀원 정보를 입력해 주세요." : "바꿀 정보를 고친 뒤 저장해 주세요."}</DialogDescription></DialogHeader>
      <form noValidate onSubmit={handleSubmit(onSave)}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="member-photo">프로필 사진</FieldLabel>
            <div className="w-40"><PhotoSlot photo={photo} name={name} /></div>
            <Input id="member-photo" type="file" accept="image/*" onChange={event => { const file = event.target.files?.[0]; if (file) setValue("photo", URL.createObjectURL(file), { shouldDirty: true }); }} />
          </Field>
          <Field>
            <FieldLabel htmlFor="member-team">팀</FieldLabel>
            <Controller control={control} name="team" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger id="member-team" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{teamNames.map(team => <SelectItem key={team} value={team}>{team}</SelectItem>)}</SelectContent></Select>} />
          </Field>
          <Field data-invalid={!!errors.name}><FieldLabel htmlFor="member-name">이름</FieldLabel><Input id="member-name" placeholder="이름을 입력해 주세요" {...register("name")} aria-invalid={!!errors.name} /><FieldError errors={[errors.name]} /></Field>
          <Field data-invalid={!!errors.role}><FieldLabel htmlFor="member-role">역할</FieldLabel><Input id="member-role" placeholder="예: 디자인" {...register("role")} aria-invalid={!!errors.role} /><FieldError errors={[errors.role]} /></Field>
          <Field data-invalid={!!errors.email}><FieldLabel htmlFor="member-email">이메일</FieldLabel><Input id="member-email" type="email" placeholder="name@example.com" {...register("email")} aria-invalid={!!errors.email} /><FieldError errors={[errors.email]} /></Field>
          <Field><FieldLabel htmlFor="member-duties">담당</FieldLabel><Input id="member-duties" placeholder="쉼표로 구분해 주세요" {...register("duties")} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose}>취소</Button><Button type="submit">{isNew ? "추가" : "저장"}</Button></div>
        </FieldGroup>
      </form>
    </DialogContent>
  </Dialog>;
}

export function TeamMembers() {
  const [members, setMembers] = useState(sampleMembers);
  const [editing, setEditing] = useState<Member | "new" | null>(null);
  const save = (values: MemberFormData) => {
    setMembers(list => editing && editing !== "new" ? list.map(member => member.id === editing.id ? { ...values, id: member.id } : member) : [...list, { ...values, id: Date.now() }]);
    setEditing(null);
  };
  return (
    <main className="min-w-0 flex-1 px-[51px] pt-20 pb-12 max-md:px-6">
      <section aria-labelledby="team-heading" className="w-full max-w-[1076px]">
        <div className="home-heading-motion flex h-9 items-center gap-1">
          <Image src="/images/home/nav-team.png" alt="" width={36} height={36} />
          <h1 id="team-heading" className="text-xl leading-[normal] font-extrabold tracking-[-1.2px]">팀원</h1>
          <Button variant="ghost" size="sm" className="ml-auto px-3 tracking-[-0.84px] hover:bg-card/10" onClick={() => setEditing("new")}><Plus />추가하기</Button>
        </div>
        {teamNames.map(team => {
          const teamMembers = members.filter(member => member.team === team);
          return <section key={team} aria-labelledby={`team-${team}`} className="home-heading-motion mt-10">
            <div className="flex items-baseline gap-2">
              <h2 id={`team-${team}`} className="text-lg font-extrabold tracking-[-0.54px]">{team}</h2>
              <span className="text-sm font-bold text-home-brand">{teamMembers.length}</span>
            </div>
            <ul className="mt-[18px] grid grid-cols-4 gap-[18px] max-lg:grid-cols-2 max-sm:grid-cols-1">
              {teamMembers.map(member => (
                <li key={member.id}>
                  <Card className="home-bulletin-card relative isolate h-full gap-0 overflow-hidden rounded-[10px] border border-bulletin-border bg-background p-[18px] shadow-none ring-0">
                    <PhotoSlot photo={member.photo} name={member.name}><Badge variant="secondary" className="absolute top-2 right-2">{member.role}</Badge></PhotoSlot>
                    <h3 className="mt-4 text-[22px] leading-7 font-extrabold tracking-[-0.66px]">{member.name}</h3>
                    <p className="truncate text-sm leading-[17px] tracking-[-0.42px] text-muted-foreground">{member.email}</p>
                    <p className="mt-4 text-sm leading-5 tracking-[-0.42px]">{member.duties.split(",").map(duty => duty.trim()).filter(Boolean).join(" · ")}</p>
                    <Image src="/images/templates/bulletin-glow.svg" alt="" width={270} height={252} className="bulletin-glow pointer-events-none absolute -bottom-[180px] left-1/2 -z-10 max-w-none -translate-x-1/2" />
                    <button type="button" className="absolute inset-0 rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${member.name} 정보 수정`} onClick={() => setEditing(member)} />
                  </Card>
                </li>
              ))}
            </ul>
          </section>;
        })}
      </section>
      <MemberDialog member={editing} onClose={() => setEditing(null)} onSave={save} />
    </main>
  );
}
