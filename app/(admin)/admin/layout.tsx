"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
import { adminHealth, adminListFeedback } from "@/lib/admin-api";
import {
  ADMIN_REFRESH_EVENT,
  ADMIN_REFRESH_INTERVAL_MS,
} from "@/lib/admin-refresh";

type AdminNavItem = {
  href: string;
  label: string;
  exact?: boolean;
};

const NAV: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard", exact: true },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/announcements", label: "Announcements" },
  { href: "/admin/feedback", label: "Feedback" },
  { href: "/admin/voices", label: "Voices" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/highlights", label: "Highlights" },
  { href: "/admin/templates", label: "Templates" },
  { href: "/admin/docs", label: "Docs" },
  { href: "/admin/legal", label: "Legal" },
  { href: "/admin/text-to-speech", label: "Text to Speech" },
  { href: "/admin/promo-card", label: "Promo card" },
  { href: "/admin/card-backgrounds", label: "Card backgrounds" },
  { href: "/admin/models", label: "Models" },
  { href: "/admin/plans", label: "Plans" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/generations", label: "Generations" },
  { href: "/admin/page-status", label: "Page Status" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/audit", label: "Audit" },
] as const;

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [gate, setGate] = useState<"loading" | "ok" | "denied">("loading");
  const [error, setError] = useState<string | null>(null);
  const [openFeedback, setOpenFeedback] = useState(0);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent("/admin")}`);
      return;
    }
    // Prefer Appwrite labels for fast client gate; still verify via API.
    const labels = (user as { labels?: string[] }).labels || [];
    adminHealth()
      .then(() => setGate("ok"))
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Denied");
        setGate("denied");
        if (!labels.includes("admin")) {
          // soft hint
        }
      });
  }, [user, loading, router]);

  const refreshFeedbackBadge = useCallback(() => {
    if (gate !== "ok") return;
    adminListFeedback("open")
      .then((data) => setOpenFeedback(data.feedback.length))
      .catch(() => {});
  }, [gate]);

  useEffect(() => {
    if (gate !== "ok") return;
    refreshFeedbackBadge();
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      window.dispatchEvent(new Event(ADMIN_REFRESH_EVENT));
      refreshFeedbackBadge();
    }, ADMIN_REFRESH_INTERVAL_MS);
    const onFocus = () => {
      window.dispatchEvent(new Event(ADMIN_REFRESH_EVENT));
      refreshFeedbackBadge();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [gate, refreshFeedbackBadge]);

  if (loading || gate === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-eggshell)] text-sm text-[var(--color-smoke)]">
        Checking admin access…
      </div>
    );
  }

  if (gate === "denied") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--color-eggshell)] px-6 text-center">
        <h1 className="font-display text-2xl text-[var(--color-ink)]">
          Admin access required
        </h1>
        <p className="max-w-md text-sm text-[var(--color-smoke)]">
          {error ||
            "Your Appwrite user needs the `admin` label. Add it in the Appwrite console, then refresh."}
        </p>
        <Link href="/studio" className="text-sm font-medium underline">
          Back to studio
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-eggshell)] text-[var(--color-ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--color-stone)] bg-[var(--color-eggshell)]/95 backdrop-blur">
        <div className="flex h-12 w-full items-center justify-between px-4 md:px-6 2xl:px-8">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="font-display text-lg tracking-tight">
              Sonara Admin
            </Link>
            <span className="hidden text-xs text-[var(--color-ash)] sm:inline">
              {user?.email}
            </span>
          </div>
          <Link
            href="/studio"
            className="text-xs font-medium text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
          >
            ← Studio
          </Link>
        </div>
      </header>

      <div className="flex w-full gap-0">
        <aside className="hidden w-52 shrink-0 border-r border-[var(--color-stone)] md:block">
          <nav className="sticky top-12 space-y-0.5 p-3">
            {NAV.map((item) => {
              const active = item.exact
                ? pathname === item.href
                : pathname === item.href ||
                  pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-lg px-2.5 py-1.5 text-[13px] font-medium ${
                    active
                      ? "bg-[var(--color-warm-taupe)] text-[var(--color-ink)]"
                      : "text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)]/60 hover:text-[var(--color-ink)]"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span>{item.label}</span>
                    {item.href === "/admin/feedback" && openFeedback > 0 && (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-ember-orange)] px-1 text-[10px] font-semibold text-white">
                        {openFeedback > 99 ? "99+" : openFeedback}
                      </span>
                    )}
                  </span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 md:px-6 2xl:px-8">
          <div className="mb-4 flex gap-2 overflow-x-auto pb-2 md:hidden">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-full border border-[var(--color-stone)] px-3 py-1 text-xs"
              >
                <span className="inline-flex items-center gap-1.5">
                  {item.label}
                  {item.href === "/admin/feedback" && openFeedback > 0 && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-ember-orange)] px-1 text-[10px] font-semibold text-white">
                      {openFeedback > 99 ? "99+" : openFeedback}
                    </span>
                  )}
                </span>
              </Link>
            ))}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
