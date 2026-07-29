"use client";

import { useEffect, useState } from "react";
import { adminListGenerations } from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

export default function AdminGenerationsPage() {
  const [rows, setRows] = useState<
    Array<{
      id: string;
      user_id: string;
      voice_id: string;
      model_id: string;
      char_count: number;
      status: string;
      created_at: string;
    }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  function reload() {
    adminListGenerations(200)
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  return (
    <div>
      <h1 className="font-display text-3xl">Generations</h1>
      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      <div className="mt-6 overflow-x-auto rounded-[20px] border border-[var(--color-stone)]">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[var(--color-warm-taupe)] text-xs uppercase text-[var(--color-ash)]">
            <tr>
              <th className="px-3 py-2">When</th>
              <th className="px-3 py-2">User</th>
              <th className="px-3 py-2">Voice</th>
              <th className="px-3 py-2">Tokens</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-[var(--color-stone)]">
                <td className="px-3 py-2 text-xs">
                  {r.created_at?.slice(0, 19).replace("T", " ")}
                </td>
                <td className="px-3 py-2 font-mono text-xs">{r.user_id.slice(0, 12)}…</td>
                <td className="px-3 py-2 text-xs">{r.voice_id}</td>
                <td className="px-3 py-2 tabular-nums text-xs">{r.char_count}</td>
                <td className="px-3 py-2 text-xs">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
