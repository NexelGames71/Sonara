"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import {
  fetchPlans,
  startCheckout,
  fetchTopupPacks,
  topupCheckout,
  type Plan,
  type TopupPack,
} from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const API_TIERS = {
  standard: [
    ["First 500,000", "$0.040", "$40"],
    ["500,001 – 2M", "$0.035", "$35"],
    ["2 – 10M", "$0.030", "$30"],
    ["More than 10M", "Custom", "Custom"],
  ],
  premium: [
    ["First 500,000", "$0.080", "$80"],
    ["500,001 – 2M", "$0.070", "$70"],
    ["2 – 10M", "$0.060", "$60"],
    ["More than 10M", "Custom", "Custom"],
  ],
} as const;

function formatQuota(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

function formatPrice(cents: number | null | undefined): string {
  if (cents == null) return "";
  if (cents === 0) return "$0";
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

export default function PricingPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [interval, setInterval] = useState<"month" | "year">("month");
  const [mode, setMode] = useState<"subscriptions" | "api">("subscriptions");
  const [packs, setPacks] = useState<TopupPack[]>([]);

  useEffect(() => {
    fetchPlans()
      .then(setPlans)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load plans"));
    fetchTopupPacks().then(setPacks).catch(() => setPacks([]));
  }, []);

  async function onBuyPack(pack: TopupPack) {
    setError(null);
    if (!user) {
      router.push(`/login?next=${encodeURIComponent("/pricing")}`);
      return;
    }
    setBusyId(pack.product_id);
    try {
      const url = await topupCheckout(pack.product_id);
      window.location.href = url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setBusyId(null);
    }
  }

  async function onSelect(plan: Plan) {
    setError(null);
    if (plan.is_free) {
      router.push(user ? "/studio" : "/signup");
      return;
    }
    if (!user) {
      router.push(`/login?next=${encodeURIComponent("/pricing")}`);
      return;
    }
    setBusyId(plan.id);
    try {
      const url = await startCheckout(plan.id, interval);
      window.location.href = url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--color-cream)]">
      <Nav />
      <main className="mx-auto max-w-6xl px-6 py-16">
        <div className="mb-10 text-center">
          <h1 className="font-display text-4xl text-[var(--color-ink)] md:text-5xl">
            Pricing
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-[var(--color-ink-soft)]">
            {mode === "subscriptions"
              ? "Character-based plans for studio TTS. Upgrade anytime — billing is handled securely by Polar."
              : "Pay-as-you-go pricing for the Sonara Speech API, billed per 1,000 characters."}
          </p>

          {/* Subscriptions | API */}
          <div className="mt-6 inline-flex rounded-full border border-[var(--color-stone)] bg-[var(--color-cream-deep)] p-1 text-sm">
            {(["subscriptions", "api"] as const).map((mo) => (
              <button
                key={mo}
                type="button"
                onClick={() => setMode(mo)}
                className={`rounded-full px-4 py-1.5 capitalize transition ${
                  mode === mo
                    ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                    : "text-[var(--color-ink-soft)]"
                }`}
              >
                {mo === "api" ? "API" : "Subscriptions"}
              </button>
            ))}
          </div>

          {mode === "subscriptions" && (
            <div className="mt-4 flex justify-center">
              <div className="inline-flex rounded-full border border-[var(--color-stone)] bg-[var(--color-cream-deep)] p-1 text-sm">
                <button
                  type="button"
                  onClick={() => setInterval("month")}
                  className={`rounded-full px-4 py-1.5 transition ${
                    interval === "month"
                      ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                      : "text-[var(--color-ink-soft)]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setInterval("year")}
                  className={`rounded-full px-4 py-1.5 transition ${
                    interval === "year"
                      ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                      : "text-[var(--color-ink-soft)]"
                  }`}
                >
                  Yearly
                  <span className="ml-1 opacity-70">save ~17%</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {error && (
          <p className="mb-6 rounded-xl border border-[rgba(255,71,4,0.25)] bg-[rgba(255,71,4,0.08)] px-4 py-3 text-sm text-[var(--color-ember-orange)]">
            {error}
          </p>
        )}

        {mode === "subscriptions" ? (
        <>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-5">
          {plans.map((plan) => {
            const featured = plan.id === "pro";
            const priceCents =
              interval === "year" && !plan.is_free
                ? plan.price_annual_cents
                : plan.price_monthly_cents;
            const priceSuffix = plan.is_free
              ? ""
              : interval === "year"
                ? " / yr"
                : " / mo";
            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-[20px] p-6 ${
                  featured
                    ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                    : "bg-[var(--color-cream-deep)] text-[var(--color-ink)]"
                }`}
              >
                <h2 className="font-display text-xl leading-tight">
                  {plan.name.replace(/^Sonara\s+/, "")}
                </h2>
                <p
                  className={`mt-3 text-3xl font-medium ${
                    featured ? "text-white" : "text-[var(--color-ink)]"
                  }`}
                >
                  {formatPrice(priceCents)}
                  {!plan.is_free && (
                    <span
                      className={`ml-1 text-sm font-normal ${
                        featured ? "text-white/70" : "text-[var(--color-ink-muted)]"
                      }`}
                    >
                      {priceSuffix}
                    </span>
                  )}
                </p>
                {interval === "month" &&
                  !plan.is_free &&
                  plan.price_annual_cents != null && (
                    <p
                      className={`mt-1 text-xs ${
                        featured ? "text-white/60" : "text-[var(--color-ink-muted)]"
                      }`}
                    >
                      or {formatPrice(plan.price_annual_cents)} / year
                    </p>
                  )}
                <p
                  className={`mt-3 text-sm font-medium ${
                    featured ? "text-white/90" : "text-[var(--color-ink)]"
                  }`}
                >
                  {formatQuota(plan.monthly_char_quota)} tokens / month
                </p>
                <p
                  className={`mt-2 text-sm leading-snug ${
                    featured ? "text-white/70" : "text-[var(--color-ink-soft)]"
                  }`}
                >
                  {plan.tagline ||
                    (plan.is_free
                      ? "Get started with the free allowance."
                      : "Higher limits for production narration and API usage.")}
                </p>
                <ul
                  className={`mt-4 flex-1 space-y-1.5 text-xs leading-snug ${
                    featured ? "text-white/75" : "text-[var(--color-ink-soft)]"
                  }`}
                >
                  {(plan.benefits || []).slice(0, 6).map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={authLoading || busyId === plan.id}
                  onClick={() => onSelect(plan)}
                  className={`mt-6 rounded-full px-5 py-2.5 text-sm font-medium transition disabled:opacity-50 ${
                    featured
                      ? "bg-white text-[var(--color-ink)] hover:opacity-90"
                      : "bg-[var(--color-ink)] text-[var(--color-paper)] hover:opacity-90"
                  }`}
                >
                  {busyId === plan.id
                    ? "Redirecting…"
                    : plan.is_free
                      ? user
                        ? "Open Studio"
                        : "Get started"
                      : featured
                        ? "Upgrade to Pro"
                        : "Upgrade"}
                </button>
              </div>
            );
          })}
        </div>

        <p className="mx-auto mt-8 max-w-2xl text-center text-xs text-[var(--color-ink-muted)]">
          Monthly usage resets each billing period. Unused tokens do not roll
          over.
        </p>
        </>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6 text-left">
            <ApiTierTable title="Sonara Voice 0.5 — Standard API" rows={API_TIERS.standard} />
            <ApiTierTable
              title="Sonara Voice 0.5 — Premium / Cloned Voice API"
              rows={API_TIERS.premium}
            />

            <div>
              <h3 className="mb-3 font-display text-lg text-[var(--color-ink)]">
                Top up characters
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {packs.map((p) => (
                  <div
                    key={p.product_id}
                    className="rounded-2xl border border-[var(--color-stone)] bg-[var(--color-paper)] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[var(--color-ink)]">
                        {p.label}
                      </span>
                      {p.tier === "premium" && (
                        <span className="rounded-full bg-[var(--color-warm-taupe)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-graphite)]">
                          Premium
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-2xl font-semibold text-[var(--color-ink)]">
                      ${(p.price_cents / 100).toFixed(2)}
                    </div>
                    <div className="text-xs text-[var(--color-ink-soft)]">
                      {p.characters.toLocaleString()} characters
                    </div>
                    <button
                      type="button"
                      onClick={() => onBuyPack(p)}
                      disabled={busyId === p.product_id}
                      className="mt-3 h-9 w-full rounded-full bg-[var(--color-ink)] text-sm font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90 disabled:opacity-40"
                    >
                      {busyId === p.product_id ? "…" : "Top up"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-center text-xs text-[var(--color-ink-muted)]">
              Subscription tokens are spent by API calls at these rates — one token
              per character. When your balance runs out, top up to continue.
              Volumes above 10M characters/month are custom.
            </p>
          </div>
        )}

        {user && (
          <p className="mt-6 text-center text-sm text-[var(--color-ink-soft)]">
            Already subscribed?{" "}
            <Link
              href="/account/billing"
              className="font-medium text-[var(--color-ink)] underline-offset-2 hover:underline"
            >
              Manage billing
            </Link>
          </p>
        )}
      </main>
      <Footer />
    </div>
  );
}

function ApiTierTable({
  title,
  rows,
}: {
  title: string;
  rows: ReadonlyArray<readonly [string, string, string]>;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--color-stone)] bg-[var(--color-paper)]">
      <div className="border-b border-[var(--color-stone)] px-4 py-3 text-sm font-semibold text-[var(--color-ink)]">
        {title}
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
        <span>Monthly usage</span>
        <span className="text-right">Per 1,000</span>
        <span className="text-right">Per 1M</span>
      </div>
      {rows.map((r) => (
        <div
          key={r[0]}
          className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 border-t border-[var(--color-stone)] px-4 py-2.5 text-[13px]"
        >
          <span className="text-[var(--color-ink-soft)]">{r[0]}</span>
          <span className="text-right font-medium text-[var(--color-ink)]">{r[1]}</span>
          <span className="text-right text-[var(--color-ink-muted)]">{r[2]}</span>
        </div>
      ))}
    </div>
  );
}
