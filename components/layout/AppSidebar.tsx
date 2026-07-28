"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { IonIcon } from "../IonIcon";
import { Logo } from "../Logo";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import { useAuth } from "@/lib/auth-context";
import {
  fetchBillingStatus,
  fetchPageStatus,
  type BillingStatus,
} from "@/lib/api";
import { cn } from "@/lib/cn";
import { useWorkspace } from "@/lib/workspace-context";

const primaryNav = [
  { href: "/studio", label: "Home", icon: "home-outline" },
  { href: "/voices", label: "Voices", icon: "mic-outline" },
  { href: "/templates", label: "Templates", icon: "layers-outline" },
  { href: "/assets", label: "Assets", icon: "folder-open-outline" },
] as const;

const pinnedTools = [
  { label: "Text to Speech", icon: "chatbox-ellipses-outline", href: "/text-to-speech" },
  { label: "Voice Changer", icon: "people-outline", href: "/voice-changer" },
  { label: "Voice Isolator", icon: "headset-outline", href: "/voice-isolator" },
] as const;

/**
 * AppSidebar — full-height left rail modeled on the ElevenLabs product
 * shell. Top: brand + workspace switcher. Middle: primary nav + Pinned
 * tools. Bottom: plan/usage + Upgrade, an Invite card, and a Developers
 * link. Collapses to zero width (the top bar keeps a re-open toggle).
 */
export function AppSidebar({ sidebarOpen }: { sidebarOpen: boolean }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const { current } = useWorkspace();
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [promoVideoEnabled, setPromoVideoEnabled] = useState(false);

  const loadPageStatus = useCallback(() => {
    fetchPageStatus()
      .then((status) => setPromoVideoEnabled(status.pages.promo_video.enabled))
      .catch(() => setPromoVideoEnabled(false));
  }, []);

  const loadBilling = useCallback(() => {
    if (!user) {
      setBilling(null);
      return;
    }
    fetchBillingStatus()
      .then(setBilling)
      .catch(() => setBilling(null));
  }, [user]);

  useEffect(() => {
    loadBilling();
  }, [loadBilling, current?.id]);

  useEffect(() => {
    loadPageStatus();
    window.addEventListener("focus", loadPageStatus);
    window.addEventListener("sonara:page-status-updated", loadPageStatus);
    return () => {
      window.removeEventListener("focus", loadPageStatus);
      window.removeEventListener("sonara:page-status-updated", loadPageStatus);
    };
  }, [loadPageStatus]);

  useEffect(() => {
    window.addEventListener("sonara:billing-updated", loadBilling);
    return () => {
      window.removeEventListener("sonara:billing-updated", loadBilling);
    };
  }, [loadBilling]);

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-[var(--color-stone)] bg-[var(--color-eggshell)] transition-[width] duration-300",
        sidebarOpen ? "w-[248px]" : "w-0 overflow-hidden"
      )}
      aria-label="Primary navigation"
    >
      {/* Brand + workspace switcher */}
      <div className="border-b border-[var(--color-stone)] p-3">
        <div className="mb-1 flex items-center gap-2 px-2">
          <Logo />
          <span className="rounded-full bg-[var(--color-warm-taupe)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--color-smoke)]">
            Studio
          </span>
        </div>
        <WorkspaceSwitcher />
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3">
        <div className="space-y-0.5">
          {primaryNav.map((item) => {
            const isActive = isItemActive(pathname, item.href, item.label);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors",
                  isActive
                    ? "bg-[var(--color-warm-taupe)] text-[var(--color-ink)]"
                    : "text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"
                )}
              >
                <IonIcon name={item.icon} size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="mt-6 mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-smoke)]">
          Tools
        </div>
        <div className="space-y-0.5">
          {[
            ...pinnedTools,
            ...(promoVideoEnabled
              ? [
                  {
                    label: "Promo Video",
                    icon: "videocam-outline",
                    href: "/promo-video",
                  },
                ]
              : []),
          ].map((t) => {
            const isActive = pathname === t.href;
            return (
              <Link
                key={t.label}
                href={t.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors",
                  isActive
                    ? "bg-[var(--color-warm-taupe)] text-[var(--color-ink)]"
                    : "text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"
                )}
              >
                <IonIcon name={t.icon} size={16} />
                <span className="flex-1 truncate">{t.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Bottom block */}
      <div className="space-y-2 border-t border-[var(--color-stone)] p-3">
        <PlanUsage billing={billing} />

        <div className="rounded-xl bg-[var(--color-warm-taupe)] p-3">
          <div className="mb-1 flex items-center gap-2">
            <IonIcon
              name="paper-plane-outline"
              size={15}
              className="text-[var(--color-ink)]"
            />
            <span className="text-[13px] font-semibold text-[var(--color-ink)]">
              Invite team members
            </span>
          </div>
          <p className="mb-2.5 text-[11px] leading-relaxed text-[var(--color-smoke)]">
            Bring your team in to collaborate and share your creations.
          </p>
          <Link
            href="/account/workspace"
            className="inline-flex h-7 items-center rounded-full bg-[var(--color-ink)] px-3 text-[12px] font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90"
          >
            Invite
          </Link>
        </div>

        <Link
          href="/account/developers"
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors",
            pathname.startsWith("/account/developers")
              ? "bg-[var(--color-warm-taupe)] text-[var(--color-ink)]"
              : "text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"
          )}
        >
          <IonIcon name="code-slash-outline" size={16} />
          <span>Developers</span>
        </Link>
      </div>
    </aside>
  );
}

/** Compact plan + usage meter with an Upgrade CTA. */
function PlanUsage({ billing }: { billing: BillingStatus | null }) {
  const used = billing?.usage.chars_used ?? 0;
  const quota = billing?.usage.chars_quota ?? 0;
  const pct = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;
  const planName = billing?.plan.name ?? "Free";
  const paidPlan = billing ? !billing.plan.is_free : false;
  const shortPlan = planName.replace(/^Sonara\s+/i, "");

  return (
    <div className="rounded-xl border border-[var(--color-stone)] p-3">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="flex min-w-0 items-center gap-1.5 text-[12px] font-medium text-[var(--color-ink)]">
          <span className="truncate">{planName} plan</span>
          {paidPlan && (
            <span className="rounded-full bg-[var(--color-ink)] px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[var(--color-paper)]">
              {shortPlan}
            </span>
          )}
        </span>
        <Link
          href={paidPlan ? "/account/billing" : "/pricing"}
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-90",
            paidPlan
              ? "border border-[var(--color-stone)] text-[var(--color-ink)]"
              : "bg-[var(--color-ink)] text-[var(--color-paper)]"
          )}
        >
          {paidPlan ? "Manage" : "Upgrade"}
        </Link>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-warm-taupe)]">
        <div
          className="h-full rounded-full bg-[var(--color-ink)] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-1.5 text-[11px] text-[var(--color-smoke)]">
        {used.toLocaleString()} / {quota ? quota.toLocaleString() : "—"} tokens
      </div>
    </div>
  );
}

function isItemActive(pathname: string, href: string, label: string): boolean {
  if (label === "Voices") return pathname.startsWith("/voices");
  if (label === "Templates") return pathname.startsWith("/templates");
  if (label === "Assets") return pathname.startsWith("/assets");
  return pathname === href;
}
