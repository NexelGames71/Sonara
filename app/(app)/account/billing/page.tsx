"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { IonIcon } from "@/components/IonIcon";
import {
  fetchBillingStatus,
  syncBillingStatus,
  fetchPlans,
  startCheckout,
  type BillingStatus,
  type Plan,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

type Interval = "month" | "year";

function BillingInner() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const search = useSearchParams();
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [interval, setInterval] = useState<Interval>("month");
  const [checkingOut, setCheckingOut] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const checkoutOk = search.get("checkout") === "success";

  useEffect(() => {
    fetchPlans().then(setPlans).catch(() => setPlans([]));
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent("/account/billing")}`);
      return;
    }
    let active = true;
    const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

    async function load() {
      setError(null);
      try {
        if (checkoutOk) {
          setSyncing(true);
          for (let attempt = 0; attempt < 6; attempt++) {
            try {
              await syncBillingStatus();
            } catch {
              /* keep polling */
            }
            const next = await fetchBillingStatus();
            if (!active) return;
            setStatus(next);
            window.dispatchEvent(new Event("sonara:billing-updated"));
            if (!next.plan.is_free || next.subscription?.status === "active") break;
            await delay(2000);
          }
          return;
        }
        const next = await fetchBillingStatus();
        if (active) setStatus(next);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Failed to load billing");
      } finally {
        if (active) setSyncing(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [user, authLoading, router, checkoutOk]);

  async function upgrade(planId: string) {
    setCheckingOut(planId);
    setError(null);
    try {
      const url = await startCheckout(planId, interval);
      window.location.href = url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start checkout");
      setCheckingOut(null);
    }
  }

  const used = status?.usage.chars_used ?? 0;
  const quota = status?.usage.chars_quota ?? 1;
  const topup = status?.usage.topup_balance ?? 0;
  const pct = Math.min(100, Math.round((used / Math.max(1, quota)) * 100));
  const currentId = status?.plan.id;
  const anyYearly = plans.some((p) => p.has_yearly);
  const ordered = [...plans].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <h1 className="font-display text-3xl text-[var(--color-ink)]">Billing</h1>
        <p className="mt-1 text-sm text-[var(--color-smoke)]">Your plan, usage, and credits.</p>
      </header>

      {checkoutOk && (
        <div className="mb-4 flex items-center gap-2 rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-warm-taupe)] px-4 py-3 text-[13px] text-[var(--color-graphite)]">
          <IonIcon name="checkmark-circle" size={16} className="text-[#1baf7a]" />
          {syncing ? "Checkout complete — syncing your subscription…" : "Checkout complete. Your plan is up to date."}
        </div>
      )}
      {error && <p className="mb-4 text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      {/* Usage + current plan */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4">
          <div className="flex items-center justify-between text-[13px]">
            <span className="font-medium text-[var(--color-ink)]">Tokens used</span>
            <span className="tabular-nums text-[var(--color-smoke)]">
              {used.toLocaleString()} / {quota.toLocaleString()}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--color-warm-taupe)]">
            <div className="h-full rounded-full bg-[var(--color-ink)]" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2 text-[12px] text-[var(--color-smoke)]">
            {topup > 0 ? `+ ${topup.toLocaleString()} top-up credits` : "Resets monthly"}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4">
          <div className="min-w-0">
            <div className="text-[12px] uppercase tracking-wide text-[var(--color-smoke)]">Current plan</div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="text-lg font-semibold text-[var(--color-ink)]">{status?.plan.name ?? "Free"}</span>
              {status && !status.plan.is_free && (
                <span className="rounded-full bg-[var(--color-ink)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-paper)]">
                  {status.plan.name.replace(/^Sonara\s+/i, "")}
                </span>
              )}
            </div>
            {status?.subscription && (
              <div className="mt-0.5 text-[12px] text-[var(--color-smoke)]">
                {status.subscription.status}
                {status.subscription.current_period_end
                  ? ` · renews ${status.subscription.current_period_end.slice(0, 10)}`
                  : ""}
              </div>
            )}
          </div>
          <a
            href="#plans"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-stone)] px-4 text-[13px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
          >
            <IonIcon name="settings-outline" size={14} />
            Change plan
          </a>
        </div>
      </div>

      {/* Interval toggle */}
      {anyYearly && (
        <div className="mt-6 inline-flex rounded-full border border-[var(--color-stone)] p-0.5">
          {(["month", "year"] as const).map((iv) => (
            <button
              key={iv}
              onClick={() => setInterval(iv)}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                interval === iv ? "bg-[var(--color-ink)] text-[var(--color-paper)]" : "text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
              }`}
            >
              {iv === "month" ? "Monthly" : "Yearly · save 2 months"}
            </button>
          ))}
        </div>
      )}

      {/* Plan grid */}
      <div id="plans" className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {ordered.length === 0 ? (
          <div className="text-sm text-[var(--color-smoke)]">Loading plans…</div>
        ) : (
          ordered.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              interval={interval}
              current={plan.id === currentId}
              busy={checkingOut === plan.id}
              onUpgrade={() => upgrade(plan.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}

function PlanCard({
  plan,
  interval,
  current,
  busy,
  onUpgrade,
}: {
  plan: Plan;
  interval: Interval;
  current: boolean;
  busy: boolean;
  onUpgrade: () => void;
}) {
  const popular = /creator/i.test(plan.name);
  const custom =
    !plan.is_free && !plan.price_monthly_cents && !plan.price_annual_cents;

  const { main, sub } = priceOf(plan, interval);
  const benefits = plan.benefits && plan.benefits.length > 0
    ? plan.benefits
    : [`${plan.monthly_char_quota.toLocaleString()} tokens / month`];

  return (
    <div
      className={`relative flex flex-col rounded-[var(--radius-card)] border p-4 ${
        popular ? "border-[var(--color-ink)]" : "border-[var(--color-stone)]"
      } bg-[var(--color-eggshell)]`}
    >
      {popular && (
        <span className="absolute -top-2.5 left-4 rounded-full bg-[var(--color-ember-orange)] px-2.5 py-0.5 text-[11px] font-semibold text-white">
          Popular
        </span>
      )}
      <div className="text-sm font-semibold text-[var(--color-ink)]">
        {plan.name.replace(/^Sonara\s+/i, "")}
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="text-2xl font-semibold text-[var(--color-ink)]">{main}</span>
        {sub && <span className="text-[13px] text-[var(--color-smoke)]">{sub}</span>}
      </div>
      {plan.tagline && (
        <div className="mt-0.5 text-[12px] text-[var(--color-smoke)]">{plan.tagline}</div>
      )}

      <div className="mt-4">
        {current ? (
          <button
            disabled
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-[var(--color-ink)] text-[13px] font-medium text-[var(--color-ink)]"
          >
            <IonIcon name="checkmark-outline" size={15} />
            Current plan
          </button>
        ) : custom ? (
          <a
            href="mailto:feedback@sonara.app?subject=Sonara%20Enterprise"
            className="inline-flex h-9 w-full items-center justify-center rounded-full border border-[var(--color-stone)] text-[13px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
          >
            Contact sales
          </a>
        ) : (
          <button
            onClick={onUpgrade}
            disabled={busy}
            className="inline-flex h-9 w-full items-center justify-center rounded-full bg-[var(--color-ink)] text-[13px] font-medium text-[var(--color-paper)] hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "Starting…" : plan.is_free ? "Downgrade" : "Upgrade"}
          </button>
        )}
      </div>

      <ul className="mt-4 space-y-2 border-t border-[var(--color-stone)] pt-4 text-[13px]">
        {benefits.map((b, i) => (
          <li key={i} className="flex items-start gap-2 text-[var(--color-graphite)]">
            <IonIcon name="checkmark-circle" size={15} className="mt-0.5 shrink-0 text-[#1baf7a]" />
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function priceOf(plan: Plan, interval: Interval): { main: string; sub: string } {
  if (plan.is_free) return { main: "$0", sub: "/mo" };
  if (!plan.price_monthly_cents && !plan.price_annual_cents) return { main: "Custom", sub: "" };
  if (interval === "year" && plan.price_annual_cents) {
    return { main: `$${Math.round(plan.price_annual_cents / 12 / 100)}`, sub: "/mo" };
  }
  if (plan.price_monthly_cents) {
    return { main: `$${Math.round(plan.price_monthly_cents / 100)}`, sub: "/mo" };
  }
  return { main: "Custom", sub: "" };
}

export default function AccountBillingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl">
          <div className="h-40 animate-pulse rounded-[var(--radius-card)] bg-[var(--color-warm-taupe)]" />
        </div>
      }
    >
      <BillingInner />
    </Suspense>
  );
}
