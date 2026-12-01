"use server";
import { templateDocument } from "@/components/ui/rich-text-editor/schemas";
import { revalidatePath } from "next/cache";
import { withUser } from "@/lib/supabase/with-user";
import { databaseFailure, invalidInput, type Result } from "@/lib/result";
import { recordRefSchema } from "@/features/sermon/schemas";
import { getWeekly, listWeekly } from "./queries";
import { saveWeeklySchema, type WeeklyRecord } from "./schemas";

export async function loadWeekly(date: unknown) { return getWeekly(date); }
export async function loadWeeklyList() { return listWeekly(); }
export async function saveWeekly(input: unknown): Promise<Result<WeeklyRecord>> {
  const parsed = saveWeeklySchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const { ref, values } = parsed.data;
  if (values.sermonThumbnail && !values.sermon.thumbnailId) return { ok: false, error: { code: "INVALID_INPUT", message: "썸네일 업로드를 완료해 주세요", fields: { "values.sermonThumbnail": ["썸네일 업로드를 완료해 주세요"] } } };
  if (values.sermon.thumbnailEdit && !values.sermon.thumbnailId) return { ok: false, error: { code: "INVALID_INPUT", message: "사진 업로드를 완료해 주세요", fields: { "values.sermon.thumbnailEdit": ["사진 업로드를 완료해 주세요"] } } };
  const missing = values.families.findIndex(g => (g.photo || g.photo_edit) && !g.photo_id);
  if (missing !== -1) return { ok: false, error: { code: "INVALID_INPUT", message: "사진 업로드를 완료해 주세요", fields: { [`values.families.${missing}.photo`]: ["사진 업로드를 완료해 주세요"] } } };
  return withUser(async db => {
    const { error } = await db.rpc("save_weekly", {
      p_id: ref?.id ?? undefined, p_date: values.date, p_sections: values.sections,
      p_sermon: { id: ref?.sermon?.id ?? null, values: { ...values.sermon, content: templateDocument(values.sermon.content), date: values.sermon.date || null } },
      p_families: values.families.map(({ id, name, photo_id, photo_edit, leader_name, leader_answer, members }) => ({ id: id ?? null, name, photo_id, photo_edit: photo_id ? photo_edit : null, leader_name, leader_answer, members })),
      p_senders: (values.senders ?? []).map(({ id, name, generation, group_name, date, prayer }) => ({ id: id ?? null, name, generation, group_name, date: date || null, prayer })),
    });
    if (error?.code === "23505" && error.message.includes('"weekly_active_date"')) {
      const message = "이 발행일의 주보가 이미 있어요. 저장된 주보를 열어 이어서 편집해 주세요";
      return { ok: false, error: { code: "CONFLICT", message, fields: { "values.date": [message] } } };
    }
    if (error) return databaseFailure(error);
    // No revalidatePath: /home and /bulletins load on the client, and purging the router cache here froze later back/next navigation in /weekly.
    return getWeekly(values.date);
  });
}
export async function deleteWeekly(input: unknown): Promise<Result<null>> {
  const parsed = recordRefSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  return withUser(async db => {
    const { error } = await db.rpc("delete_weekly", { p_id: parsed.data.id });
    if (error) return databaseFailure(error);
    revalidatePath("/home"); revalidatePath("/bulletins");
    return { ok: true, data: null };
  });
}
