"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { IonIcon } from "./IonIcon";
import { NotificationsBell } from "./layout/NotificationsBell";
import { FeedbackButton } from "./FeedbackButton";
import { useAuth } from "@/lib/auth-context";
import { useTheme, type Theme } from "@/lib/theme";

const THEME_LABEL: Record<Theme, string> = { light: "Light", dark: "Dark", system: "System" };
const nextTheme = (t: Theme): Theme => (t === "light" ? "dark" : t === "dark" ? "system" : "light");
import { fetchBillingStatus, type BillingStatus } from "@/lib/api";
import { useWorkspace } from "@/lib/workspace-context";

type Props = {
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
};

export function StudioNav({ onToggleSidebar, sidebarOpen }: Props) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { current } = useWorkspace();
  const [menuOpen, setMenuOpen] = useState(false);
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [billingLoading, setBillingLoading] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const loadBilling = useCallback(() => {
    if (!user) {
      setBilling(null);
      return;
    }
    setBillingLoading(true);
    setBillingError(null);
    fetchBillingStatus()
      .then((data) => setBilling(data))
      .catch((e) => {
        setBilling(null);
        setBillingError(e instanceof Error ? e.message : "Usage unavailable");
      })
      .finally(() => setBillingLoading(false));
  }, [user]);

  useEffect(() => {
    loadBilling();
  }, [loadBilling, current?.id]);

  useEffect(() => {
    window.addEventListener("sonara:billing-updated", loadBilling);
    return () => {
      window.removeEventListener("sonara:billing-updated", loadBilling);
    };
  }, [loadBilling]);

  async function handleSignOut() {
    await signOut();
    setMenuOpen(false);
    router.replace("/login");
  }

  // First letter of the user's name, falling back to email, then "U".
  const avatarLetter =
    (user?.name?.trim()[0] ?? user?.email?.[0] ?? "U").toUpperCase();
  const accountName = user?.name || user?.email?.split("@")[0] || "Guest";
  const workspaceName = user?.name
    ? `${user.name.split(" ")[0]}'s Studio`
    : "Personal Studio";
  const used = billing?.usage.chars_used ?? 0;
  const quota = billing?.usage.chars_quota ?? 0;
  const usagePct = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;
  const planName = billing?.plan.name ?? "Free";
  const paidPlan = billing ? !billing.plan.is_free : false;
  const shortPlan = planName.replace(/^Sonara\s+/i, "");

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-stone)] bg-[var(--color-eggshell)]/85 backdrop-blur-md">
      <div className="flex h-14 items-center gap-4 px-4">
        <button
          onClick={onToggleSidebar}
          aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--color-smoke)] transition-colors hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"
        >
          <IonIcon name="menu-outline" size={22} />
        </button>

        <div className="flex flex-1 justify-center">
          <div className="relative hidden w-full max-w-xl md:block">
            <IonIcon
              name="search-outline"
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-smoke)]"
            />
            <input
              type="search"
              placeholder="Search voices, projects…"
              aria-label="Search"
              className="h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-smoke)]/80 transition-colors focus:border-[var(--color-ink)] focus:outline-none focus:ring-2 focus:ring-[var(--color-ink)]/10"
            />
          </div>
          <button
            aria-label="Search"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--color-smoke)] transition-colors hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)] md:hidden"
          >
            <IonIcon name="search-outline" size={20} />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {paidPlan && (
            <Link
              href="/account/billing"
              className="hidden rounded-full bg-[var(--color-ink)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-paper)] transition-opacity hover:opacity-90 sm:inline-flex"
            >
              {shortPlan}
            </Link>
          )}
          <FeedbackButton />
          <Link
            href="/"
            className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium text-[var(--color-graphite)] transition-colors hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)] sm:inline-flex"
          >
            <IonIcon name="globe-outline" size={15} />
            <span>Home</span>
          </Link>
          <NotificationsBell />
          <Link
            href="/docs"
            className="hidden h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[var(--color-graphite)] transition-colors hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)] sm:inline-flex"
          >
            <IonIcon name="book-outline" size={15} />
            <span>Docs</span>
          </Link>

          {/* User menu */}
          <div className="relative ml-1" ref={ref}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Account menu"
              className="group flex h-9 items-center gap-1 rounded-full bg-gradient-to-br from-[var(--color-clay)] to-[var(--color-rust)] pl-0.5 pr-2 text-sm font-medium text-white shadow-sm transition-transform hover:scale-[1.03]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/10">
                {avatarLetter}
              </span>
              <IonIcon
                name="chevron-down-outline"
                size={13}
                className={`transition-transform ${menuOpen ? "rotate-180" : ""}`}
              />
            </button>
            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 z-40 mt-2 w-[320px] overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-eggshell)] shadow-[var(--shadow-lift)]"
              >
                <div className="border-b border-[var(--color-line)] bg-[var(--color-cream)] p-3">
                  <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-warm-taupe)] p-3">
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full border border-[var(--color-ink)]" />
                        <span className="text-sm font-medium text-[var(--color-ink)]">
                          Usage
                        </span>
                      </div>
                      <Link
                        href={paidPlan ? "/account/billing" : "/pricing"}
                        onClick={() => setMenuOpen(false)}
                        className="rounded-full bg-[var(--color-ink)] px-3 py-1 text-[11px] font-medium text-[var(--color-paper)] transition-transform hover:scale-[1.02]"
                      >
                        {paidPlan ? "Manage" : "Upgrade"}
                      </Link>
                    </div>
                    {billingLoading ? (
                      <div className="h-10 animate-pulse rounded-lg bg-[var(--color-cream-deep)]" />
                    ) : billingError ? (
                      <p className="text-xs leading-relaxed text-[var(--color-rust)]">
                        {billingError}
                      </p>
                    ) : (
                      <>
                        <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--color-ink-muted)]">
                          <span className="flex items-center gap-1.5">
                            {planName} plan
                            {paidPlan && (
                              <span className="rounded-full bg-[var(--color-ink)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--color-paper)]">
                                {shortPlan}
                              </span>
                            )}
                          </span>
                          <span>{usagePct}% used</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-cream-deep)]">
                          <div
                            className="h-full rounded-full bg-[var(--color-ink)] transition-all"
                            style={{ width: `${usagePct}%` }}
                          />
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="text-[var(--color-ink-muted)]">
                            Monthly tokens
                          </span>
                          <span className="font-medium text-[var(--color-ink)]">
                            {used.toLocaleString()} /{" "}
                            {quota ? quota.toLocaleString() : "—"}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mt-2 rounded-xl border border-[var(--color-line)] bg-[var(--color-warm-taupe)] p-3">
                    <div className="text-[11px] uppercase tracking-[0.12em] text-[var(--color-ink-muted)]">
                      Current workspace
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--color-violet-spark)] to-[var(--color-ember-orange)] text-sm font-medium text-white">
                        {avatarLetter}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-[var(--color-ink)]">
                          {workspaceName}
                        </div>
                        <div className="truncate text-xs text-[var(--color-ink-muted)]">
                          {accountName}
                        </div>
                      </div>
                      <Link
                        href="/account/billing"
                        onClick={() => setMenuOpen(false)}
                        aria-label="Manage workspace billing"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--color-line)] text-[var(--color-ink-soft)] transition-colors hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)]"
                      >
                        <IonIcon name="swap-horizontal-outline" size={16} />
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="border-b border-[var(--color-line)] py-2">
                  <MenuLink
                    href="/account/billing"
                    icon="card-outline"
                    label="Billing and plan"
                    onSelect={() => setMenuOpen(false)}
                  />
                  <MenuLink
                    href="/account/api-keys"
                    icon="key-outline"
                    label="API keys"
                    onSelect={() => setMenuOpen(false)}
                  />
                  <MenuLink
                    href="/studio"
                    icon="time-outline"
                    label="Generation history"
                    onSelect={() => setMenuOpen(false)}
                  />
                </div>

                <div className="border-b border-[var(--color-line)] py-2">
                  <MenuLink
                    href="/account/settings"
                    icon="settings-outline"
                    label="Settings"
                    onSelect={() => setMenuOpen(false)}
                  />
                  <MenuButton
                    icon="contrast-outline"
                    label="Theme"
                    trailing={THEME_LABEL[theme]}
                    onClick={() => setTheme(nextTheme(theme))}
                  />
                  <MenuLink
                    href="/account/developers"
                    icon="analytics-outline"
                    label="Usage analytics"
                    onSelect={() => setMenuOpen(false)}
                  />
                </div>

                <div className="border-b border-[var(--color-line)] py-2">
                  <MenuLink
                    href="/docs"
                    icon="help-circle-outline"
                    label="Help and docs"
                    onSelect={() => setMenuOpen(false)}
                  />
                  <MenuLink
                    href="/legal/terms"
                    icon="shield-checkmark-outline"
                    label="Privacy and terms"
                    onSelect={() => setMenuOpen(false)}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex w-full items-center gap-2.5 px-4 py-3 text-left text-sm text-[var(--color-ink)] transition-colors hover:bg-[var(--color-cream)]"
                >
                  <IonIcon name="log-out-outline" size={16} />
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

function MenuLink({
  href,
  icon,
  label,
  onSelect,
}: {
  href: string;
  icon: string;
  label: string;
  onSelect: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onSelect}
      role="menuitem"
      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--color-ink)] transition-colors hover:bg-[var(--color-cream)]"
    >
      <IonIcon name={icon} size={16} className="text-[var(--color-ink-soft)]" />
      <span className="flex-1">{label}</span>
    </Link>
  );
}

function MenuButton({
  icon,
  label,
  trailing,
  onClick,
}: {
  icon: string;
  label: string;
  trailing?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-[var(--color-ink)] transition-colors hover:bg-[var(--color-cream)]"
    >
      <IonIcon name={icon} size={16} className="text-[var(--color-ink-soft)]" />
      <span className="flex-1">{label}</span>
      {trailing ? (
        <span className="text-xs text-[var(--color-ink-muted)]">{trailing}</span>
      ) : (
        <IonIcon
          name="chevron-forward-outline"
          size={14}
          className="text-[var(--color-ink-muted)]"
        />
      )}
    </button>
  );
}
