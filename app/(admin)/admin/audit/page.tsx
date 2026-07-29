"use client";

import { useEffect, useState } from "react";
import { adminListAudit } from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

export default function AdminAuditPage() {
  const [rows, setRows] = useState<
    Array<{
      id: number;
      actor_user_id: string;
      action: string;
      entity_type: string;
      entity_id: string;
      payload: Record<string, unknown>;
      created_at: string;
    }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  function reload() {
    adminListAudit(200)
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  return (
    <div>
      <h1 className="font-display text-3xl">Audit log</h1>
      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      <ul className="mt-6 divide-y divide-[var(--color-stone)] rounded-[20px] border border-[var(--color-stone)]">
        {rows.length === 0 && (
          <li className="px-4 py-6 text-sm text-[var(--color-ash)]">
            No admin actions yet.
          </li>
        )}
        {rows.map((r) => (
          <li key={r.id} className="px-4 py-3 text-sm">
            <p className="font-medium">
              {r.action} {r.entity_type}{" "}
              <span className="font-mono text-xs text-[var(--color-ash)]">
                {r.entity_id}
              </span>
            </p>
            <p className="text-xs text-[var(--color-smoke)]">
              {r.created_at?.slice(0, 19).replace("T", " ")} · actor{" "}
              {r.actor_user_id.slice(0, 10)}…
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
