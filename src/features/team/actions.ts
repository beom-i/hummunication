"use server";
import { z } from "zod";
import { withUser } from "@/lib/supabase/with-user";
import { databaseFailure, failure, invalidInput, type Result } from "@/lib/result";
import { imageExtension } from "@/features/files/utils/image-type";
import { saveMemberSchema, teamNames, type Member } from "./schemas";
import { calendarMonthPattern, type CalendarEvent } from "./calendar";
import { icalMonthEvents } from "./ical-events";

const bucket = "team-photos";

export async function loadMembers(): Promise<Result<Member[]>> {
  return withUser(async db => {
    const { data, error } = await db.from("team_member").select("id,team,name,email,birthday,photo_path").order("created_at").order("id");
    if (error) return databaseFailure(error);
    const paths = data.flatMap(member => member.photo_path ?? []);
    const signed = paths.length ? await db.storage.from(bucket).createSignedUrls(paths, 3600) : { data: [], error: null };
    if (signed.error) return databaseFailure(signed.error);
    const urls = new Map(signed.data.map(file => [file.path, file.signedUrl]));
    return { ok: true, data: data.map(({ photo_path, team, birthday, ...member }) => ({
      ...member,
      birthday: birthday ?? "",
      team: teamNames.find(name => name === team) ?? teamNames[0],
      photo: photo_path ? urls.get(photo_path) ?? null : null,
    })) };
  });
}

// Uploads the new photo first, then writes the row; the replaced photo is removed only after the row points away from it.
export async function saveMember(input: unknown): Promise<Result<null>> {
  const form = z.instanceof(FormData).safeParse(input);
  if (!form.success) return invalidInput(form.error);
  const entries = Object.fromEntries([...form.data].filter(([, value]) => !(value instanceof File && value.size === 0)));
  const parsed = saveMemberSchema.safeParse(entries);
  if (!parsed.success) return invalidInput(parsed.error);
  const { id, photo, birthday, ...values } = parsed.data;
  return withUser(async db => {
    let photoPath: string | undefined;
    if (photo) {
      const extension = await imageExtension(photo);
      if (!extension) return failure("INVALID_INPUT", "사진 파일 형식을 확인해 주세요");
      photoPath = `${crypto.randomUUID()}.${extension}`;
      const uploaded = await db.storage.from(bucket).upload(photoPath, photo, { contentType: photo.type, upsert: false });
      if (uploaded.error) return databaseFailure(uploaded.error);
    }
    const row = { ...values, birthday: birthday || null, ...(photoPath && { photo_path: photoPath }) };
    let oldPath: string | null = null;
    let error;
    if (id) {
      const current = await db.from("team_member").select("photo_path").eq("id", id).maybeSingle();
      oldPath = current.data?.photo_path ?? null;
      const updated = await db.from("team_member").update(row).eq("id", id).select("id");
      error = current.error ?? updated.error ?? (updated.data?.length ? null : { code: "P0002" });
    } else {
      ({ error } = await db.from("team_member").insert(row));
    }
    if (error) {
      if (photoPath) await db.storage.from(bucket).remove([photoPath]);
      return databaseFailure(error);
    }
    if (photoPath && oldPath) await db.storage.from(bucket).remove([oldPath]);
    return { ok: true, data: null };
  });
}

export async function deleteMember(input: unknown): Promise<Result<null>> {
  const id = z.uuid().safeParse(input);
  if (!id.success) return invalidInput(id.error);
  return withUser(async db => {
    const { data, error } = await db.from("team_member").delete().eq("id", id.data).select("photo_path");
    if (error) return databaseFailure(error);
    if (!data.length) return failure("NOT_FOUND", "이미 삭제된 팀원이에요. 목록을 다시 확인해 주세요");
    if (data[0].photo_path) await db.storage.from(bucket).remove([data[0].photo_path]);
    return { ok: true, data: null };
  });
}

// Work events for one yyyy-MM month, read fresh from the team Google Calendar's private iCal address (server-only env).
export async function loadWorkEvents(input: unknown): Promise<Result<CalendarEvent[]>> {
  const month = z.string().regex(calendarMonthPattern).safeParse(input);
  if (!month.success) return invalidInput(month.error);
  return withUser(async () => {
    const url = process.env.GOOGLE_CALENDAR_ICS_URL;
    if (!url) return failure("INTERNAL_ERROR", "캘린더 주소가 설정되지 않았어요. 관리자에게 알려 주세요");
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) return failure("INTERNAL_ERROR", "구글 캘린더를 불러오지 못했어요. 잠시 후 다시 시도해 주세요");
    return { ok: true, data: icalMonthEvents(await response.text(), month.data) };
  });
}
