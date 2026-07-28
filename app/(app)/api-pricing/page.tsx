"use client";

import Link from "next/link";
import { Card } from "@/components/ui";
import { IonIcon } from "@/components/IonIcon";

/**
 * API pricing — pay-as-you-go rates for the Sonara Speech API, separate from
 * the app subscription plans. Subscription tokens are spent at these same
 * rates; when the balance runs out, the user tops up.
 */
type Tier = { usage: string; per1k: string; per1m: string };

const STANDARD: Tier[] = [
  { usage: "First 500,000", per1k: "$0.040", per1m: "$40" },
  { usage: "500,001 – 2 million", per1k: "$0.035", per1m: "$35" },
  { usage: "2 – 10 million", per1k: "$0.030", per1m: "$30" },
  { usage: "More than 10 million", per1k: "Custom", per1m: "Custom" },
];

const PREMIUM: Tier[] = [
  { usage: "First 500,000", per1k: "$0.080", per1m: "$80" },
  { usage: "500,001 – 2 million", per1k: "$0.070", per1m: "$70" },
  { usage: "2 – 10 million", per1k: "$0.060", per1m: "$60" },
  { usage: "More than 10 million", per1k: "Custom", per1m: "Custom" },
];

export default function ApiPricingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--color-smoke)]">
          Developers
        </p>
        <h1 className="mt-2 font-display text-3xl text-[var(--color-ink)]">
          API pricing
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--color-smoke)]">
          Pay-as-you-go pricing for the Sonara Speech API, billed per 1,000
          characters. Rates step down automatically as your monthly usage grows.
        </p>
      </header>

      <PricingTable title="Sonara Voice 0.5 — Standard API" tiers={STANDARD} />
      <PricingTable
        title="Sonara Voice 0.5 — Premium / Cloned Voice API"
        tiers={PREMIUM}
      />

      <Card surface="raised" className="flex items-start gap-3 p-4">
        <IonIcon
          name="information-circle-outline"
          size={20}
          className="mt-0.5 shrink-0 text-[var(--color-graphite)]"
        />
        <div className="text-[13px] leading-relaxed text-[var(--color-graphite)]">
          <p>
            <span className="font-medium text-[var(--color-ink)]">
              Using a subscription plan?
            </span>{" "}
            Your monthly tokens are spent by API calls at these same rates — one
            token per character. When your balance runs out, top up to keep
            making requests.
          </p>
          <p className="mt-2 text-[var(--color-smoke)]">
            Volumes above 10 million characters/month are custom — get in touch
            for enterprise rates.
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Link
          href="/account/billing"
          className="inline-flex h-10 items-center rounded-full bg-[var(--color-ink)] px-5 text-sm font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90"
        >
          Top up balance
        </Link>
        <Link
          href="/account/developers"
          className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--color-stone)] px-5 text-sm font-medium text-[var(--color-graphite)] transition-colors hover:bg-[var(--color-warm-taupe)]"
        >
          <IonIcon name="code-slash-outline" size={16} />
          Back to Developers
        </Link>
      </div>
    </div>
  );
}

function PricingTable({ title, tiers }: { title: string; tiers: Tier[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-[var(--color-stone)] px-4 py-3 text-sm font-semibold text-[var(--color-ink)]">
        {title}
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-x-4 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-smoke)]">
        <span>Monthly usage</span>
        <span className="text-right">Per 1,000 chars</span>
        <span className="text-right">Per 1M</span>
      </div>
      {tiers.map((t) => (
        <div
          key={t.usage}
          className="grid grid-cols-[1fr_auto_auto] items-center gap-x-4 border-t border-[var(--color-stone)] px-4 py-2.5 text-[13px]"
        >
          <span className="text-[var(--color-graphite)]">{t.usage}</span>
          <span className="text-right font-medium text-[var(--color-ink)]">
            {t.per1k}
          </span>
          <span className="text-right text-[var(--color-smoke)]">{t.per1m}</span>
        </div>
      ))}
    </Card>
  );
}
