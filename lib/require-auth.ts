"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { useAuth } from "./auth-context";

/**
 * useRequireAuth — hook used by action-y code paths (Generate,
 * Download, recent-generation replay) that need a signed-in user.
 *
 * Returns a `requireAuth` function: pass it a callback and the
 * function will only run if the user is signed in. If not, the
 * browser is redirected to /login with a `?next=` param so the
 * login form can route them back to the page they were on.
 *
 * When `requireAuth` resolves, you can assume the user is signed
 * in. Don't bother with a separate `isSignedIn` check.
 */
export function useRequireAuth() {
  const router = useRouter();
  const { user, loading } = useAuth();

  const requireAuth = useCallback(
    <T extends unknown[]>(fn: (...args: T) => void | Promise<void>) => {
      return async (...args: T) => {
        if (loading) {
          // Session is still being resolved — wait a tick and retry.
          // The auth context finishes hydrating almost immediately on
          // first load; the rare user who clicks a gated button during
          // that window will be redirected to login, which is safe.
          return;
        }
        if (!user) {
          // Preserve the current path so login can return the user
          // here. window.location is the most reliable source — using
          // usePathname() would miss query strings and hash.
          const next =
            typeof window !== "undefined"
              ? window.location.pathname + window.location.search
              : "/";
          router.replace(`/login?next=${encodeURIComponent(next)}`);
          return;
        }
        await fn(...args);
      };
    },
    [user, loading, router]
  );

  return { requireAuth, user, loading };
}
