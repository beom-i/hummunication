import { LoginForm } from "@/features/auth/components/login-form";

export default function Page() {
  return (
    <div className="home-theme">
      <div className="flex min-h-svh w-full items-center justify-center bg-[radial-gradient(40%_40%_at_50%_30%,var(--panel),var(--background))] p-6">
        <LoginForm className="max-w-[340px]" />
      </div>
    </div>
  );
}
