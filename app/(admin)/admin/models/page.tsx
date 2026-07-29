"use client";

import { useEffect, useState } from "react";
import {
  adminListModels,
  adminSaveModel,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

export default function AdminModelsPage() {
  const [rows, setRows] = useState<
    Array<{
      id: string;
      label: string;
      description: string;
      f5_name: string;
      ckpt_file: string;
      enabled: boolean;
      is_default: boolean;
      sort_order: number;
    }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  function reload() {
    adminListModels()
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  return (
    <div>
      <h1 className="font-display text-3xl">Models</h1>
      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      <ul className="mt-6 divide-y divide-[var(--color-stone)] rounded-[20px] border border-[var(--color-stone)]">
        {rows.map((m) => (
          <li key={m.id} className="flex items-center justify-between px-4 py-3 text-sm">
            <div>
              <p className="font-medium">
                {m.label}{" "}
                {m.is_default && (
                  <span className="text-xs text-[var(--color-ash)]">default</span>
                )}
              </p>
              <p className="font-mono text-xs text-[var(--color-ash)]">
                {m.id} · {m.f5_name} · {m.enabled ? "enabled" : "disabled"}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-full border border-[var(--color-stone)] px-3 py-1 text-xs"
                onClick={async () => {
                  await adminSaveModel(
                    {
                      label: m.label,
                      description: m.description,
                      f5_name: m.f5_name,
                      ckpt_file: m.ckpt_file,
                      enabled: !m.enabled,
                      is_default: m.is_default,
                      sort_order: m.sort_order,
                    },
                    m.id
                  );
                  reload();
                }}
              >
                {m.enabled ? "Disable" : "Enable"}
              </button>
              {!m.is_default && (
                <button
                  type="button"
                  className="rounded-full border border-[var(--color-stone)] px-3 py-1 text-xs"
                  onClick={async () => {
                    await adminSaveModel(
                      {
                        label: m.label,
                        description: m.description,
                        f5_name: m.f5_name,
                        ckpt_file: m.ckpt_file,
                        enabled: m.enabled,
                        is_default: true,
                        sort_order: m.sort_order,
                      },
                      m.id
                    );
                    reload();
                  }}
                >
                  Make default
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
