import * as z from "zod";

export const teamNames = ["커뮤니케이션팀", "기자팀"] as const;

export const memberSchema = z.object({
  team: z.enum(teamNames),
  name: z.string().trim().min(1, "이름을 입력해 주세요"),
  role: z.string().trim().min(1, "역할을 입력해 주세요"),
  email: z.string().trim().min(1, "이메일을 입력해 주세요").pipe(z.email("올바른 이메일을 입력해 주세요")),
  duties: z.string().trim(),
  photo: z.string(),
});
export type MemberFormData = z.infer<typeof memberSchema>;
export const memberDefaultValues: MemberFormData = { team: "커뮤니케이션팀", name: "", role: "", email: "", duties: "", photo: "" };
