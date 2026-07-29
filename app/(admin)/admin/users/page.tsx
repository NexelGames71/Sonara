"use client";

import { useCallback, useEffect, useState } from "react";
import { adminListUsers } from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

export default function AdminUsersPage() {
  const [rows, setRows] = useState<
    Array<{
      user_id: string;
      usage: Array<{ year_month: string; chars_used: number }>;
      subscription: {
        plan_id: string;
        status: string;
        polar_subscription_id: string | null;
      } | null;
    }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    adminListUsers()
      .then((data) => {
        setRows(data);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useAdminAutoRefresh(load);

  return (
    <div>
      <h1 className="font-display text-3xl">Users</h1>
      <p className="mt-1 text-sm text-[var(--color-smoke)]">
        Aggregated from usage and subscriptions (identity lives in Appwrite).
      </p>
      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      <div className="mt-6 overflow-x-auto rounded-[20px] border border-[var(--color-stone)]">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-[var(--color-warm-taupe)] text-xs uppercase text-[var(--color-ash)]">
            <tr>
              <th className="px-3 py-2">User ID</th>
              <th className="px-3 py-2">Plan</th>
              <th className="px-3 py-2">Usage</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-[var(--color-ash)]">
                  No usage or subscriptions yet.
                </td>
              </tr>
            )}
            {rows.map((u) => (
              <tr key={u.user_id} className="border-t border-[var(--color-stone)]">
                <td className="px-3 py-2.5 font-mono text-xs">{u.user_id}</td>
                <td className="px-3 py-2.5 text-xs">
                  {u.subscription
                    ? `${u.subscription.plan_id} (${u.subscription.status})`
                    : "—"}
                </td>
                <td className="px-3 py-2.5 text-xs text-[var(--color-smoke)]">
                  {u.usage
                    .slice(0, 3)
                    .map((x) => `${x.year_month}: ${x.chars_used} tokens`)
                    .join(" · ") || "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
