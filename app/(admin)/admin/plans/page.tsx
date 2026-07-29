"use client";

import { useEffect, useState } from "react";
import { adminListPlans, adminUpdatePlan } from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

type PlanRow = {
  id: string;
  name: string;
  polar_product_id: string | null;
  polar_product_id_yearly?: string | null;
  monthly_char_quota: number;
  price_monthly_cents?: number | null;
  price_annual_cents?: number | null;
  tagline?: string | null;
  sort_order: number;
  active: boolean;
  is_free: boolean;
};

type Draft = {
  polar_product_id: string;
  polar_product_id_yearly: string;
  monthly_char_quota: string;
};

export default function AdminPlansPage() {
  const [rows, setRows] = useState<PlanRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});

  function reload() {
    adminListPlans()
      .then((plans) => {
        setRows(plans);
        const d: Record<string, Draft> = {};
        for (const p of plans) {
          d[p.id] = {
            polar_product_id: p.polar_product_id || "",
            polar_product_id_yearly: p.polar_product_id_yearly || "",
            monthly_char_quota: String(p.monthly_char_quota),
          };
        }
        setDrafts(d);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  return (
    <div>
      <h1 className="font-display text-3xl">Plans</h1>
      <p className="mt-1 text-sm text-[var(--color-smoke)]">
        Map Polar monthly/yearly product IDs to token quotas.
      </p>
      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      <div className="mt-6 space-y-4">
        {rows
          .filter((p) => p.active || p.is_free)
          .map((p) => (
            <div
              key={p.id}
              className="rounded-[20px] border border-[var(--color-stone)] p-4"
            >
              <div className="flex items-center justify-between">
                <p className="font-medium">
                  {p.name}{" "}
                  <span className="font-mono text-xs text-[var(--color-ash)]">
                    {p.id}
                  </span>
                </p>
                <div className="flex items-center gap-2 text-xs text-[var(--color-ash)]">
                  {p.price_monthly_cents != null && (
                    <span>${(p.price_monthly_cents / 100).toFixed(0)}/mo</span>
                  )}
                  {p.is_free && <span>free tier</span>}
                  {!p.active && <span>inactive</span>}
                </div>
              </div>
              {p.tagline && (
                <p className="mt-1 text-xs text-[var(--color-smoke)]">{p.tagline}</p>
              )}
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <label className="text-xs text-[var(--color-smoke)]">
                  Polar monthly product ID
                  <input
                    className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 font-mono text-xs"
                    value={drafts[p.id]?.polar_product_id ?? ""}
                    onChange={(e) =>
                      setDrafts({
                        ...drafts,
                        [p.id]: {
                          ...drafts[p.id],
                          polar_product_id: e.target.value,
                        },
                      })
                    }
                  />
                </label>
                <label className="text-xs text-[var(--color-smoke)]">
                  Polar yearly product ID
                  <input
                    className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 font-mono text-xs"
                    value={drafts[p.id]?.polar_product_id_yearly ?? ""}
                    onChange={(e) =>
                      setDrafts({
                        ...drafts,
                        [p.id]: {
                          ...drafts[p.id],
                          polar_product_id_yearly: e.target.value,
                        },
                      })
                    }
                    disabled={p.is_free}
                  />
                </label>
                <label className="text-xs text-[var(--color-smoke)]">
                  Monthly token quota
                  <input
                    type="number"
                    className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
                    value={drafts[p.id]?.monthly_char_quota ?? ""}
                    onChange={(e) =>
                      setDrafts({
                        ...drafts,
                        [p.id]: {
                          ...drafts[p.id],
                          monthly_char_quota: e.target.value,
                        },
                      })
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                className="mt-3 rounded-full bg-[var(--color-ink)] px-4 py-1.5 text-xs font-medium text-[var(--color-paper)]"
                onClick={async () => {
                  try {
                    await adminUpdatePlan(p.id, {
                      polar_product_id:
                        drafts[p.id]?.polar_product_id || null,
                      polar_product_id_yearly:
                        drafts[p.id]?.polar_product_id_yearly || null,
                      monthly_char_quota: Number(
                        drafts[p.id]?.monthly_char_quota || 0
                      ),
                    });
                    reload();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : "Save failed");
                  }
                }}
              >
                Save
              </button>
            </div>
          ))}
      </div>
    </div>
  );
}
