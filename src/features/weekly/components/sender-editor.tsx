"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Controller, useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { Field, FieldLabel, FieldDescription } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Textarea } from "@/components/ui/textarea";
import { ContentEntryList } from "./content-entry-list";
import { CardPreview } from "./card-preview";
import { ContentEditorLayout } from "./content-editor-layout";
import { useCardPages } from "../templates/card-pages";
import type { WeeklyFormData } from "../schemas";
import { newSender } from "@/features/sender/schemas";
import { SenderCard } from "../templates/sender-card";

export function SenderList({ onEdit }: { onEdit: (index: number) => void }) {
  const { control } = useFormContext<WeeklyFormData>();
  const { fields, append, remove } = useFieldArray({ control, name: "senders" });
  const senders = useWatch({ control, name: "senders" }) ?? [];
  return <ContentEntryList entries={fields.map((field, index) => ({ id: field.id, name: senders[index]?.name ?? "" }))} kind="파송자" onEdit={onEdit} onRemove={remove} onAdd={() => { append(newSender(), { shouldFocus: false }); onEdit(fields.length); }} />;
}

export function SenderEditor({ index }: { index: number }) {
  const [page, setPage] = useState(0);
  const { senders } = useCardPages();
  const count = senders[index]?.length ?? 1;
  const current = Math.min(page, count - 1);
  const { control, register, formState: { errors } } = useFormContext<WeeklyFormData>();
  const senderErrors = errors.senders?.[index];
  const fields = [{ name: "name", label: "이름", placeholder: "이름을 입력해 주세요 (성 포함)" }, { name: "generation", label: "기수", placeholder: "예: 40" }, { name: "group_name", label: "소속 순", placeholder: "소속 순 이름을 입력해 주세요" }, { name: "date", label: "파송 날짜", placeholder: "날짜를 입력해 주세요" }] as const;
  return <ContentEditorLayout preview={
    <CardPreview label="파송자 카드뉴스 미리보기" navigationLabel="파송자 카드" index={current} count={count} onNavigate={setPage}>
      <div key={current} className="weekly-enter"><SenderCard index={index} page={current} /></div>
    </CardPreview>
  }>
    <section className="family-form-card sender-form-card flex flex-col gap-6" aria-label="파송자 정보 입력">
      {fields.map(({ name, label, placeholder }) => <Field key={name} className="gap-3"><FieldLabel required={name === "name" || name === "generation"} htmlFor={`sender-${name}`}>{label}</FieldLabel>{name === "date" ? <Controller control={control} name={`senders.${index}.date`} render={({ field }) => <DatePicker id="sender-date" name={field.name} ref={field.ref} value={field.value ?? ""} onValueChange={field.onChange} onBlur={field.onBlur} aria-invalid={!!senderErrors?.date} aria-describedby="sender-date-description" />} /> : <Input id={`sender-${name}`} inputMode={name === "generation" ? "numeric" : undefined} variant="filled" placeholder={placeholder} aria-required={name === "name" || name === "generation"} {...register(`senders.${index}.${name}`)} aria-invalid={!!senderErrors?.[name]} aria-describedby={name === "group_name" ? "sender-group_name-description" : undefined} />}{(name === "group_name" || name === "date") && <FieldDescription id={`sender-${name}-description`}>관리용 정보예요. 카드에는 표시되지 않아요.</FieldDescription>}</Field>)}
      <Field className="gap-3"><FieldLabel required htmlFor="sender-prayer">기도제목</FieldLabel><Controller control={control} name={`senders.${index}.prayer`} render={({ field }) => <PrayerList value={field.value ?? ""} onChange={field.onChange} onBlur={field.onBlur} inputRef={field.ref} invalid={!!senderErrors?.prayer} />} /></Field>
    </section>
  </ContentEditorLayout>;
}

// Stored as one prayer per line; each line gets its own box, and a typed or pasted line break splits into a new box.
function PrayerList({ value, onChange, onBlur, inputRef, invalid }: { value: string; onChange: (value: string) => void; onBlur: () => void; inputRef: React.Ref<HTMLTextAreaElement>; invalid: boolean }) {
  const list = useRef<HTMLDivElement>(null);
  const items = value.split("\n");
  const focus = (at: number) => requestAnimationFrame(() => list.current?.querySelectorAll("textarea")[at]?.focus());
  return <div ref={list} className="flex flex-col gap-2">
    {items.map((item, i) => <div key={i} className="flex items-start gap-2">
      <Textarea id={i === 0 ? "sender-prayer" : undefined} ref={i === 0 ? inputRef : undefined} aria-required={i === 0} variant="filled" rows={1} className="min-h-[52px] resize-none" aria-label={`기도제목 ${i + 1}`} placeholder="기도제목을 입력해 주세요" value={item} onBlur={onBlur} aria-invalid={invalid} onChange={event => {
        const parts = event.target.value.split("\n");
        onChange(items.toSpliced(i, 1, ...parts).join("\n"));
        if (parts.length > 1) focus(i + parts.length - 1);
      }} />
      {items.length > 1 && <Button variant="ghost" size="xs" onClick={() => { onChange(items.toSpliced(i, 1).join("\n")); focus(Math.max(0, i - 1)); }} aria-label={`기도제목 ${i + 1} 삭제`} className="mt-2.5 size-8 shrink-0 rounded-full bg-secondary p-0"><Image src="/images/weekly/cb1b2.svg" alt="" width={11} height={12} /></Button>}
    </div>)}
    <Button variant="outline" className="mt-1 h-10 gap-2 self-center rounded-full border-dashed px-4 text-base font-bold" onClick={() => { onChange([...items, ""].join("\n")); focus(items.length); }}>기도제목 추가하기<Image src="/images/weekly/5d700.svg" alt="" width={20} height={20} /></Button>
  </div>;
}
