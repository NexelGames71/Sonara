"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "@/lib/auth-context";
import { authErrorMessage } from "@/lib/auth";
import { IonIcon } from "@/components/IonIcon";

/**
 * AuthForm — used by both /login and /signup. Takes a mode so the
 * copy, button label, and submit handler match the page. Email +
 * password + optional name field for signup.
 */
export function AuthForm({
  mode,
}: {
  mode: "login" | "signup";
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn, signUp, user, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextPath = useMemo(() => {
    const raw = searchParams.get("next");
    return raw?.startsWith("/") && !raw.startsWith("//") ? raw : "/studio";
  }, [searchParams]);

  useEffect(() => {
    if (!loading && user && mode === "login") {
      router.replace(nextPath);
    }
  }, [loading, mode, nextPath, router, user]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await signIn(email, password);
      } else {
        await signUp(email, password, name || undefined);
      }
      router.push(nextPath);
      router.refresh();
    } catch (e) {
      setError(authErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  const isSignup = mode === "signup";
  const title = isSignup ? "Create your account" : "Welcome back";
  const subtitle = isSignup
    ? "Sign up to save voices, generations, and continue across devices."
    : "Sign in to access the Studio, your saved voices, and recent generations.";
  const buttonLabel = isSignup ? "Create account" : "Sign in";
  const altPrompt = isSignup ? "Already have an account?" : "New to Sonara?";
  const altLink = isSignup ? "/login" : "/signup";
  const altLinkLabel = isSignup ? "Sign in" : "Create an account";

  return (
    <div className="w-full max-w-sm rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-8 shadow-sm">
      <div className="mb-6 text-center">
        <h1 className="font-display text-2xl text-[var(--color-ink)]">{title}</h1>
        <p className="mt-2 text-sm text-[var(--color-ink-soft)]">{subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {isSignup && (
          <Field
            label="Name"
            type="text"
            value={name}
            onChange={setName}
            placeholder="Your name"
            autoComplete="name"
          />
        )}
        <Field
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          placeholder={isSignup ? "At least 8 characters" : "Your password"}
          autoComplete={isSignup ? "new-password" : "current-password"}
          required
          minLength={isSignup ? 8 : undefined}
        />

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-[var(--color-rust)]/30 bg-[var(--color-rust)]/5 px-3 py-2 text-sm text-[var(--color-rust)]">
            <IonIcon name="alert-circle-outline" size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--color-clay)] px-5 py-2.5 text-sm font-medium text-white transition-all hover:scale-[1.01] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              {isSignup ? "Creating account…" : "Signing in…"}
            </>
          ) : (
            <>{buttonLabel}</>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[var(--color-ink-muted)]">
        {altPrompt}{" "}
        <Link
          href={altLink}
          className="font-medium text-[var(--color-ink)] underline decoration-[var(--color-taupe)] decoration-2 underline-offset-4 hover:decoration-[var(--color-ink)]"
        >
          {altLinkLabel}
        </Link>
      </p>
    </div>
  );
}

function Field({
  label,
  type,
  value,
  onChange,
  placeholder,
  required,
  minLength,
  autoComplete,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-medium text-[var(--color-ink-soft)]">
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        className="h-10 w-full rounded-lg border border-[var(--color-line)] bg-white px-3 text-sm text-[var(--color-ink)] transition-colors focus:border-[var(--color-clay)] focus:outline-none focus:ring-2 focus:ring-[var(--color-clay)]/20"
      />
    </div>
  );
}
