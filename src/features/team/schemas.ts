import * as z from "zod";
import { photoSchema } from "@/features/files/schemas";

export const teamNames = ["커뮤니케이션팀", "기자팀"] as const;

// Limits mirror the team_member check constraints.
export const memberSchema = z.object({
  team: z.enum(teamNames),
  name: z.string().trim().min(1, "이름을 입력해 주세요").max(50, "50자 이하로 입력해 주세요"),
  role: z.string().trim().min(1, "역할을 입력해 주세요").max(30, "30자 이하로 입력해 주세요"),
  email: z.string().trim().min(1, "이메일을 입력해 주세요").pipe(z.email("올바른 이메일을 입력해 주세요")),
  duties: z.string().trim().max(200, "200자 이하로 입력해 주세요"),
  photo: photoSchema.optional(),
});
export type MemberFormData = z.infer<typeof memberSchema>;
export const memberDefaultValues: MemberFormData = { team: "커뮤니케이션팀", name: "", role: "", email: "", duties: "" };

export const saveMemberSchema = memberSchema.extend({ id: z.uuid().optional() });
export type Member = Omit<MemberFormData, "photo"> & { id: string; photo: string | null };
