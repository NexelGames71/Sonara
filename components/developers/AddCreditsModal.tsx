"use client";

import { useEffect, useMemo, useState } from "react";
import { IonIcon } from "@/components/IonIcon";
import { fetchTopupOptions, topupCheckout, type PwywTier } from "@/lib/api";

/**
 * AddCreditsModal — pay-what-you-want "Add credits" dialog (ElevenLabs-style).
 * Enter a dollar amount (min per tier); characters are computed live at the
 * tier rate, and "Add credits" opens the Polar checkout for that amount.
 */

// Fallback tiers (real Polar PWYW product ids) so the modal works before the
// packs endpoint is live. standard: 250 chars/¢ ($10 = 250K). premium: 125.
const FALLBACK_PWYW: PwywTier[] = [
  { product_id: "05f89301-ab73-4b9a-8e15-630582298833", tier: "standard", min_cents: 1000, chars_per_cent: 250 },
  { product_id: "75e45853-9975-4d03-9255-ffffa0c0e54e", tier: "premium", min_cents: 2000, chars_per_cent: 125 },
];

export function AddCreditsModal({
  balance,
  onClose,
}: {
  balance: number;
  onClose: () => void;
}) {
  const [tiers, setTiers] = useState<PwywTier[]>(FALLBACK_PWYW);
  const [tier, setTier] = useState<"standard" | "premium">("standard");
  const [dollars, setDollars] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTopupOptions()
      .then((o) => {
        if (o.pwyw.length) setTiers(o.pwyw);
      })
      .catch(() => {});
  }, []);

  const current = useMemo(
    () => tiers.find((t) => t.tier === tier) ?? FALLBACK_PWYW.find((t) => t.tier === tier)!,
    [tiers, tier]
  );
  const minDollars = current.min_cents / 100;
  const presets = [minDollars, minDollars * 2, minDollars * 5];

  const amountCents = Math.round((parseFloat(dollars) || 0) * 100);
  const belowMin = amountCents < current.min_cents;
  const topupChars = amountCents * current.chars_per_cent;

  // Keep the amount at/above the tier minimum when switching tiers.
  useEffect(() => {
    if ((parseFloat(dollars) || 0) * 100 < current.min_cents) {
      setDollars(String(minDollars));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier]);

  async function confirm() {
    if (belowMin) return;
    setBusy(true);
    setError(null);
    try {
      const url = await topupCheckout(current.product_id, amountCents);
      window.location.href = url; // → Polar checkout
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start checkout");
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] rounded-2xl border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-5 shadow-[var(--shadow-lift)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-[var(--color-ink)]">Add credits</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)]"
          >
            <IonIcon name="close-outline" size={18} />
          </button>
        </div>

        {/* Tier */}
        <div className="mb-3 inline-flex rounded-full border border-[var(--color-stone)] p-1 text-[13px]">
          {(["standard", "premium"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTier(t)}
              className={`rounded-full px-3 py-1 transition-colors ${
                tier === t
                  ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                  : "text-[var(--color-smoke)]"
              }`}
            >
              {t === "premium" ? "Premium / Cloned" : "Standard"}
            </button>
          ))}
        </div>

        {/* Amount */}
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-medium text-[var(--color-ink)]">Top up by</span>
          <span className="text-[var(--color-smoke)]">
            ${(amountCents / 100).toFixed(2)} = {topupChars.toLocaleString()} characters
          </span>
        </div>
        <div className="mt-1.5 flex items-center rounded-xl border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 focus-within:border-[var(--color-ink)]">
          <span className="text-[var(--color-smoke)]">$</span>
          <input
            type="number"
            min={minDollars}
            step={1}
            value={dollars}
            onChange={(e) => setDollars(e.target.value)}
            className="h-11 w-full bg-transparent px-2 text-lg font-semibold text-[var(--color-ink)] outline-none"
          />
        </div>
        {belowMin && (
          <p className="mt-1 text-[12px] text-[var(--color-ember-orange)]">
            Minimum ${minDollars.toFixed(0)} for {tier === "premium" ? "premium" : "standard"} credits.
          </p>
        )}

        <div className="mt-3 flex justify-center gap-2">
          {presets.map((p) => (
            <button
              key={p}
              onClick={() => setDollars(String(p))}
              className="rounded-full border border-[var(--color-stone)] px-4 py-1.5 text-[13px] font-medium text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]"
            >
              ${p.toFixed(0)}
            </button>
          ))}
        </div>

        {/* Summary */}
        <div className="mt-4 space-y-2 border-t border-[var(--color-stone)] pt-3 text-[13px]">
          <Row label="Balance remaining" value={`${balance.toLocaleString()} chars`} />
          <Row label="Top up credits" value={`+${topupChars.toLocaleString()} chars`} />
          <div className="flex items-center justify-between font-semibold text-[var(--color-ink)]">
            <span>After top up</span>
            <span>{(balance + topupChars).toLocaleString()} chars</span>
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-[var(--color-smoke)]">
          Sales tax or VAT may be added per your local regulations. Credits never
          expire and are consumed after your monthly plan quota.
        </p>

        {error && (
          <p className="mt-2 text-[13px] text-[var(--color-ember-orange)]">{error}</p>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="h-10 rounded-full px-4 text-sm font-medium text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]"
          >
            Cancel
          </button>
          <button
            onClick={confirm}
            disabled={busy || belowMin}
            className="h-10 rounded-full bg-[var(--color-ink)] px-5 text-sm font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {busy ? "Redirecting…" : "Add credits"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-[var(--color-smoke)]">
      <span>{label}</span>
      <span className="text-[var(--color-graphite)]">{value}</span>
    </div>
  );
}
