"use client";

import { useCallback, useEffect, useState } from "react";
import {
  adminGetSettings,
  adminPutSetting,
  settingEnabled,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

const PAGE_FLAGS = [
  {
    key: "promo_video_enabled",
    title: "Promo Video",
    path: "/promo-video",
    description:
      "Controls the promotional LTX video generator page and blocks its backend generation endpoints while off.",
  },
] as const;

export default function AdminPageStatusPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  const load = useCallback(() => {
    adminGetSettings()
      .then((data) => {
        setSettings(data);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useAdminAutoRefresh(() => {
    if (!busyKey) load();
  });

  async function toggle(key: string, enabled: boolean) {
    setBusyKey(key);
    setError(null);
    try {
      await adminPutSetting(key, enabled ? "true" : "false");
      setSettings((prev) => ({ ...prev, [key]: enabled ? "true" : "false" }));
      window.dispatchEvent(new Event("sonara:page-status-updated"));
      setSaved(key);
      setTimeout(() => setSaved(null), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl">Page Status</h1>
      <p className="mt-1 max-w-2xl text-sm text-[var(--color-smoke)]">
        Turn unreleased product pages on or off. Disabled pages are hidden from
        the app navigation and their backend actions are blocked.
      </p>

      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}

      <div className="mt-6 max-w-3xl divide-y divide-[var(--color-stone)] rounded-[20px] border border-[var(--color-stone)] bg-[var(--color-eggshell)]">
        {PAGE_FLAGS.map((flag) => {
          const enabled = settingEnabled(settings, flag.key);
          const busy = busyKey === flag.key;
          return (
            <div
              key={flag.key}
              className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold">{flag.title}</h2>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      enabled
                        ? "bg-[rgba(27,175,122,0.14)] text-[#1baf7a]"
                        : "bg-[var(--color-warm-taupe)] text-[var(--color-smoke)]"
                    }`}
                  >
                    {enabled ? "Active" : "Off"}
                  </span>
                  {saved === flag.key && (
                    <span className="text-xs text-[#1baf7a]">Saved</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-[var(--color-smoke)]">
                  {flag.description}
                </p>
                <p className="mt-2 font-mono text-xs text-[var(--color-ash)]">
                  {flag.path} · {flag.key}
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => toggle(flag.key, !enabled)}
                className={`inline-flex h-9 min-w-24 items-center justify-center rounded-full px-4 text-sm font-medium transition disabled:opacity-50 ${
                  enabled
                    ? "border border-[var(--color-stone)] text-[var(--color-ink)]"
                    : "bg-[var(--color-ink)] text-[var(--color-paper)]"
                }`}
              >
                {busy ? "Saving" : enabled ? "Deactivate" : "Activate"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
