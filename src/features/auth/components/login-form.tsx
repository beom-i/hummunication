"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { LockKeyhole, User } from "lucide-react";
import "@/features/home/components/home-motion.css";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { type LoginFormData, loginDefaultValues, loginSchema } from "./schemas";
import { toast } from "sonner";
import { safeNextPath } from "../utils/session";

// Accounts are issued by an admin — there is intentionally no sign-up link.
export function LoginForm({
  className,
  ...props
}: React.ComponentPropsWithoutRef<"div">) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: loginDefaultValues,
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      const { error } = await createClient().auth.signInWithPassword(values);
      if (error) {
        let message = "로그인하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요";
        if (error.code === "invalid_credentials") message = "이메일 또는 비밀번호가 올바르지 않아요. 다시 확인해 주세요";
        else if (error.status === 429) message = "요청이 많아요. 잠시 후 다시 시도해 주세요";
        setError("root", { message }); toast.error(message, { id: "login-error" }); return;
      }
    } catch {
      const message = "로그인하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요";
      setError("root", { message }); toast.error(message, { id: "login-error" }); return;
    }
    toast.dismiss("login-error");
    toast.dismiss("authentication");
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(safeNextPath(next));
    router.refresh();
  });

  const field = "h-[52px] rounded-[14px] border-bulletin-border bg-panel pl-11 text-[15px] focus-visible:border-home-brand/60 focus-visible:ring-home-brand/20 md:text-[15px]";
  return (
    <div className={cn("login-rise flex w-full flex-col items-center", className)} {...props}>
      <div className="grid size-14 place-items-center overflow-hidden rounded-2xl border border-bulletin-border bg-panel">
        <Image src="/images/splash/rock-photo.webp" alt="" width={39} height={54} className="h-[54px] w-auto object-contain" priority />
      </div>
      <h1 className="mt-[22px] mb-[26px] text-[22px] font-extrabold tracking-[-0.8px]">HUMMUNICATION에 로그인</h1>
      <form onSubmit={onSubmit} noValidate className="w-full">
        <FieldGroup className="gap-2.5">
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="email" className="sr-only">아이디</FieldLabel>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-4 size-[17px] -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input {...register("email")} id="email" type="email" autoComplete="email" placeholder="아이디(이메일)" aria-invalid={!!errors.email} className={field} />
            </div>
            <FieldError errors={[errors.email]} />
          </Field>
          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="password" className="sr-only">비밀번호</FieldLabel>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute top-1/2 left-4 z-10 size-[17px] -translate-y-1/2 text-muted-foreground" aria-hidden />
              <PasswordInput {...register("password")} id="password" autoComplete="current-password" placeholder="비밀번호" aria-invalid={!!errors.password} className={field} />
            </div>
            <FieldError errors={[errors.password]} />
          </Field>
          <FieldError>{errors.root?.message}</FieldError>
          <Button type="submit" className="press-spring mt-1.5 h-[52px] w-full rounded-[14px] bg-home-brand text-[15.5px] font-bold tracking-[-0.3px] text-background hover:bg-home-brand/90" disabled={isSubmitting} aria-busy={isSubmitting} aria-label="로그인">
            {isSubmitting ? <Spinner aria-label="불러오는 중" /> : "로그인"}
          </Button>
        </FieldGroup>
      </form>
    </div>
  );
}
