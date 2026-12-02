"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { reportServerError } from "@/features/auth/utils/report-server-error";
import { setFormErrors } from "@/lib/form-errors";
import { failure, type Result } from "@/lib/result";
import { deleteMember, loadMembers, saveMember } from "../actions";
import { type Member, type MemberFormData, memberDefaultValues, memberSchema, teamNames } from "../schemas";
import "@/features/home/components/home-motion.css";

function PhotoSlot({ photo, name, children }: { photo: string | null; name: string; children?: React.ReactNode }) {
  return <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-dashed border-bulletin-border bg-muted/40">
    {photo
      ? <Image src={photo} alt={`${name} 사진`} fill sizes="252px" unoptimized className="object-cover" />
      : <div className="flex h-full flex-col items-center justify-center gap-1 text-xs tracking-[-0.36px] text-muted-foreground"><Image src="/images/home/nav-team.png" alt="" width={36} height={36} className="opacity-60" />프로필 사진</div>}
    {children}
  </div>;
}

async function fetchMembers(): Promise<Result<Member[]>> {
  try { return await loadMembers(); } catch { return failure("INTERNAL_ERROR", "팀원을 불러오지 못했어요. 연결을 확인해 주세요"); }
}

// Keyed by member, so each open starts from that member's values without syncing state in effects.
function MemberForm({ member, onClose, onSaved }: { member: Member | "new"; onClose: () => void; onSaved: () => Promise<void> }) {
  const form = useForm<MemberFormData>({ resolver: zodResolver(memberSchema), mode: "onTouched", defaultValues: member === "new" ? memberDefaultValues : { team: member.team, name: member.name, role: member.role, email: member.email, duties: member.duties } });
  const { control, register, handleSubmit, setValue, formState: { errors, isSubmitting } } = form;
  const [file, name] = useWatch({ control, name: ["photo", "name"] });
  const preview = useMemo(() => file ? URL.createObjectURL(file) : null, [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isNew = member === "new";

  const save = handleSubmit(async values => {
    const data = new FormData();
    for (const [key, value] of Object.entries(values)) if (value !== undefined) data.append(key, value);
    if (member !== "new") data.append("id", member.id);
    try {
      const result = await saveMember(data);
      if (!result.ok) { setFormErrors(form, result.error); reportServerError(result.error); return; }
      await onSaved();
      toast.success(isNew ? "팀원을 추가했어요" : "팀원 정보를 저장했어요");
    } catch {
      const message = "저장하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요";
      form.setError("root", { message }); toast.error(message);
    }
  });
  const remove = async () => {
    if (member === "new") return;
    setDeleting(true);
    try {
      const result = await deleteMember(member.id);
      if (!result.ok) { form.setError("root", { message: result.error.message }); reportServerError(result.error); return; }
      await onSaved();
      toast.success("팀원을 삭제했어요");
    } catch {
      const message = "삭제하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요";
      form.setError("root", { message }); toast.error(message);
    } finally { setDeleting(false); }
  };

  const busy = isSubmitting || deleting;
  return <>
      <DialogHeader><DialogTitle>{isNew ? "팀원 추가" : "팀원 수정"}</DialogTitle><DialogDescription>{isNew ? "새 팀원 정보를 입력해 주세요." : "바꿀 정보를 고친 뒤 저장해 주세요."}</DialogDescription></DialogHeader>
      <form noValidate onSubmit={save}>
        <FieldGroup>
          <Field data-invalid={!!errors.photo}>
            <FieldLabel htmlFor="member-photo">프로필 사진</FieldLabel>
            <div className="max-w-40"><PhotoSlot photo={preview ?? (member === "new" ? null : member.photo)} name={name} /></div>
            <Input id="member-photo" type="file" accept="image/png,image/jpeg,image/webp" onChange={event => setValue("photo", event.target.files?.[0], { shouldDirty: true, shouldValidate: true })} aria-invalid={!!errors.photo} />
            <FieldError errors={[errors.photo]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="member-team">팀</FieldLabel>
            <Controller control={control} name="team" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger id="member-team" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{teamNames.map(team => <SelectItem key={team} value={team}>{team}</SelectItem>)}</SelectContent></Select>} />
          </Field>
          <Field data-invalid={!!errors.name}><FieldLabel htmlFor="member-name">이름</FieldLabel><Input id="member-name" placeholder="이름을 입력해 주세요" {...register("name")} aria-invalid={!!errors.name} /><FieldError errors={[errors.name]} /></Field>
          <Field data-invalid={!!errors.role}><FieldLabel htmlFor="member-role">역할</FieldLabel><Input id="member-role" placeholder="예: 디자인" {...register("role")} aria-invalid={!!errors.role} /><FieldError errors={[errors.role]} /></Field>
          <Field data-invalid={!!errors.email}><FieldLabel htmlFor="member-email">이메일</FieldLabel><Input id="member-email" type="email" placeholder="name@example.com" {...register("email")} aria-invalid={!!errors.email} /><FieldError errors={[errors.email]} /></Field>
          <Field data-invalid={!!errors.duties}><FieldLabel htmlFor="member-duties">담당</FieldLabel><Input id="member-duties" placeholder="쉼표로 구분해 주세요" {...register("duties")} aria-invalid={!!errors.duties} /><FieldError errors={[errors.duties]} /></Field>
          <FieldError errors={[errors.root]} />
          {confirmDelete
            ? <div className="flex items-center justify-end gap-2"><span className="mr-auto text-sm">이 팀원을 삭제할까요?</span><Button type="button" variant="outline" disabled={deleting} onClick={() => setConfirmDelete(false)}>취소</Button><Button type="button" variant="destructive" loading={deleting} onClick={remove}>삭제</Button></div>
            : <div className="flex justify-end gap-2">
              {!isNew && <Button type="button" variant="ghost" className="mr-auto text-destructive" disabled={busy} onClick={() => setConfirmDelete(true)}>삭제</Button>}
              <Button type="button" variant="outline" disabled={busy} onClick={onClose}>취소</Button>
              <Button type="submit" loading={isSubmitting} disabled={deleting}>{isNew ? "추가" : "저장"}</Button>
            </div>}
        </FieldGroup>
      </form>
  </>;
}

export function TeamMembers() {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [loadError, setLoadError] = useState("");
  // Editing keeps the last member while closed so the dialog's exit animation still shows its form.
  const [editing, setEditing] = useState<Member | "new">("new");
  const [open, setOpen] = useState(false);
  const show = useCallback((result: Result<Member[]>) => {
    if (!result.ok) { setLoadError(result.error.message); reportServerError(result.error); return; }
    setLoadError("");
    setMembers(result.data);
  }, []);
  useEffect(() => {
    let cancelled = false;
    void fetchMembers().then(result => { if (!cancelled) show(result); });
    return () => { cancelled = true; };
  }, [show]);
  const edit = (member: Member | "new") => { setEditing(member); setOpen(true); };
  const loading = members === null && !loadError;

  return (
    <main className="min-w-0 flex-1 px-[51px] pt-20 pb-12 max-md:px-6">
      <section aria-labelledby="team-heading" className="w-full max-w-[1076px]">
        <div className="home-heading-motion flex h-9 items-center gap-1">
          <Image src="/images/home/nav-team.png" alt="" width={36} height={36} />
          <h1 id="team-heading" className="text-xl leading-[normal] font-extrabold tracking-[-1.2px]">팀원</h1>
          <Button variant="ghost" size="sm" className="ml-auto px-3 tracking-[-0.84px] hover:bg-card/10" disabled={!members} onClick={() => edit("new")}><Plus />추가하기</Button>
        </div>
        {loadError && <p className="mt-5 text-sm text-destructive">{loadError}</p>}
        {!loadError && teamNames.map(team => {
          const teamMembers = members?.filter(member => member.team === team) ?? [];
          return <section key={team} aria-labelledby={`team-${team}`} className="home-heading-motion mt-10">
            <div className="flex items-baseline gap-2">
              <h2 id={`team-${team}`} className="text-lg font-extrabold tracking-[-0.54px]">{team}</h2>
              {!loading && <span className="text-sm font-bold text-home-brand">{teamMembers.length}</span>}
            </div>
            {!loading && !teamMembers.length && <p className="mt-[18px] text-sm text-muted-foreground">아직 팀원이 없어요. 오른쪽 위 추가하기로 넣어 주세요.</p>}
            <ul className="mt-[18px] grid grid-cols-4 gap-[18px] max-lg:grid-cols-2 max-sm:grid-cols-1">
              {loading && Array.from({ length: 4 }, (_, index) => <li key={index} aria-hidden="true"><Skeleton className="h-[300px] rounded-[10px]" /></li>)}
              {teamMembers.map(member => (
                <li key={member.id}>
                  <Card className="home-bulletin-card relative isolate h-full gap-0 overflow-hidden rounded-[10px] border border-bulletin-border bg-background p-[18px] shadow-none ring-0">
                    <PhotoSlot photo={member.photo} name={member.name}><Badge variant="secondary" className="absolute top-2 right-2">{member.role}</Badge></PhotoSlot>
                    <h3 className="mt-4 text-[22px] leading-7 font-extrabold tracking-[-0.66px]">{member.name}</h3>
                    <p className="truncate text-sm leading-[17px] tracking-[-0.42px] text-muted-foreground">{member.email}</p>
                    <p className="mt-4 text-sm leading-5 tracking-[-0.42px]">{member.duties.split(",").map(duty => duty.trim()).filter(Boolean).join(" · ")}</p>
                    <Image src="/images/templates/bulletin-glow.svg" alt="" width={270} height={252} className="bulletin-glow pointer-events-none absolute -bottom-[180px] left-1/2 -z-10 max-w-none -translate-x-1/2" />
                    <button type="button" className="absolute inset-0 rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`${member.name} 정보 수정`} onClick={() => edit(member)} />
                  </Card>
                </li>
              ))}
            </ul>
          </section>;
        })}
      </section>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="weekly-popover max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl">
          <MemberForm key={editing === "new" ? "new" : editing.id} member={editing} onClose={() => setOpen(false)} onSaved={async () => { show(await fetchMembers()); setOpen(false); }} />
        </DialogContent>
      </Dialog>
    </main>
  );
}
