"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth-context";

/**
 * NavAuth — the right-side actions of the marketing Nav. Reads the
 * current user from the auth context and shows the appropriate
 * sign-in / sign-up / open-studio button(s). Rendered as a client
 * island so the rest of the Nav can stay a server component.
 */
export function NavAuth() {
  const { user, loading } = useAuth();

  if (loading) {
    // Reserve the space so the layout doesn't shift when the user
    // state resolves.
    return <div className="h-9 w-24" />;
  }

  if (user) {
    return (
      <Link
        href="/studio"
        className="rounded-full bg-[var(--color-clay)] px-5 py-2 text-sm font-medium text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
      >
        Open Studio
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/login"
        className="hidden text-sm text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)] sm:inline"
      >
        Sign in
      </Link>
      <Link
        href="/signup"
        className="rounded-full bg-[var(--color-clay)] px-5 py-2 text-sm font-medium text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
      >
        Try free
      </Link>
    </div>
  );
}
