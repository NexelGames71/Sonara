"use client";

import Link from "next/link";
import type { BillingStatus } from "@/lib/api";

/**
 * Compact studio header card for the active workspace plan and token usage.
 */
export function UsageMeter({ billing }: { billing: BillingStatus | null }) {
  if (!billing) return null;

  const { plan, usage, subscription } = billing;
  const pct = Math.min(
    100,
    Math.round((usage.chars_used / Math.max(1, usage.chars_quota)) * 100)
  );
  const planName = plan.name.replace(/^Sonara\s+/i, "");

  return (
    <div className="flex min-w-[280px] flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-line)] bg-white px-4 py-3">
      <div className="min-w-[200px] flex-1">
        <div className="mb-1.5 flex justify-between text-xs text-[var(--color-smoke)]">
          <span>
            {planName}
          </span>
          <span className="text-[var(--color-ink)]">
            {usage.chars_used.toLocaleString()} /{" "}
            {usage.chars_quota.toLocaleString()} tokens
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-stone)]">
          <div
            className="h-full rounded-full bg-[var(--color-ink)] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <Link
        href="/account/billing"
        className="rounded-full border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink)]"
      >
        Manage plan
      </Link>
    </div>
  );
}
