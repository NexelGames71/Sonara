"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import {
  fetchBillingStatus,
  syncBillingStatus,
  type BillingStatus,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

function BillingInner() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const search = useSearchParams();
  const [status, setStatus] = useState<BillingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const busy = false;
  const checkoutOk = search.get("checkout") === "success";

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent("/account/billing")}`);
      return;
    }
    let active = true;
    const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    async function loadBilling() {
      setError(null);
      try {
        if (checkoutOk) {
          setSyncing(true);
          setSyncError(null);
          for (let attempt = 0; attempt < 6; attempt += 1) {
            try {
              await syncBillingStatus();
            } catch (e) {
              if (active) {
                setSyncError(
                  e instanceof Error
                    ? e.message
                    : "Could not pull the latest Polar subscription state"
                );
              }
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
        if (active) {
          setError(e instanceof Error ? e.message : "Failed to load billing");
        }
      } finally {
        if (active) setSyncing(false);
      }
    }

    void loadBilling();
    return () => {
      active = false;
    };
  }, [user, authLoading, router, checkoutOk]);

  if (authLoading || (!status && !error && user)) {
    return (
      <div className="mx-auto max-w-lg animate-pulse rounded-2xl bg-[var(--color-cream-deep)] p-10" />
    );
  }

  const used = status?.usage.chars_used ?? 0;
  const quota = status?.usage.chars_quota ?? 1;
  const pct = Math.min(100, Math.round((used / quota) * 100));
  const paidPlan = status ? !status.plan.is_free : false;
  const pendingPlan =
    status?.subscription?.status === "checkout_pending" ||
    status?.subscription?.status === "incomplete";
  const displayPlan = status?.plan.name.replace(/^Sonara\s+/i, "") ?? "Free";

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-display text-3xl text-[var(--color-ink)]">Billing</h1>
      <p className="mt-2 text-sm text-[var(--color-ink-soft)]">
        Plan and usage.
      </p>

      {checkoutOk && (
        <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {syncing
            ? "Checkout complete. Syncing your Polar subscription into Sonara now..."
            : paidPlan
              ? "Checkout complete. Your plan is active in Sonara."
              : pendingPlan
                ? "Checkout complete. Your paid plan is pending Polar activation, so Free tokens stay active until the subscription is confirmed."
                : "Checkout complete. The Polar webhook may still be finishing."}
        </p>
      )}

      {syncError && checkoutOk && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Polar sync needs attention: {syncError}
        </p>
      )}

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </p>
      )}

      {status && (
        <div className="mt-8 space-y-6 rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-6">
          <div>
            <p className="text-xs uppercase tracking-wide text-[var(--color-ink-muted)]">
              Current plan
            </p>
            <div className="mt-1 flex items-center gap-2">
              <p className="text-xl font-medium text-[var(--color-ink)]">
                {status.plan.name}
              </p>
              {paidPlan && (
                <span className="rounded-full bg-[var(--color-ink)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-paper)]">
                  {displayPlan}
                </span>
              )}
            </div>
            {status.subscription && (
              <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
                Status: {status.subscription.status}
                {status.subscription.activation_date
                  ? ` - active ${status.subscription.activation_date.slice(0, 10)}`
                  : ""}
                {status.subscription.current_period_end
                  ? ` · renews/ends ${status.subscription.current_period_end.slice(0, 10)}`
                  : ""}
              </p>
            )}
          </div>

          <div>
            <div className="mb-2 flex justify-between text-sm">
              <span className="text-[var(--color-ink-soft)]">
                Usage ({status.usage.year_month})
              </span>
              <span className="text-[var(--color-ink)]">
                {used.toLocaleString()} / {quota.toLocaleString()} tokens
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--color-cream-deep)]">
              <div
                className="h-full rounded-full bg-[var(--color-ink)] transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/pricing"
              className="rounded-full border border-[var(--color-line)] bg-white px-5 py-2.5 text-sm font-medium text-[var(--color-ink)]"
            >
              Change plan
            </Link>
            {false && (
              <button
                type="button"
                disabled
                className="rounded-full bg-[var(--color-ink)] px-5 py-2.5 text-sm font-medium text-[var(--color-paper)] disabled:opacity-50"
              >
                {busy ? "Opening…" : "Manage in Polar"}
              </button>
            )}
          </div>

          {!status.polar_configured && (
            <p className="text-xs text-[var(--color-ink-muted)]">
              Polar is not configured on the API yet. Set POLAR_ACCESS_TOKEN to
              enable checkout and the customer portal.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function AccountBillingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-lg animate-pulse rounded-2xl bg-[var(--color-cream-deep)] p-10" />
      }
    >
      <BillingInner />
    </Suspense>
  );
}
