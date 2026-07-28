import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-96 w-full max-w-sm animate-pulse rounded-2xl bg-white/60" />}>
      <AuthForm mode="login" />
    </Suspense>
  );
}
