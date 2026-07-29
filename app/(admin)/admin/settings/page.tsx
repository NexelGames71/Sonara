"use client";

import { useCallback, useEffect, useState } from "react";
import { adminGetSettings, adminPutSetting } from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [freeChars, setFreeChars] = useState("50000");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);

  const load = useCallback(() => {
    adminGetSettings()
      .then((s) => {
        setSettings(s);
        if (s.free_monthly_chars) setFreeChars(s.free_monthly_chars);
        setDirty(false);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useAdminAutoRefresh(() => {
    if (!dirty) load();
  });

  const visibleSettings = Object.fromEntries(
    Object.entries(settings).filter(([key]) => !key.startsWith("promo_"))
  );

  return (
    <div>
      <h1 className="font-display text-3xl">Settings</h1>
      <p className="mt-1 text-sm text-[var(--color-smoke)]">
        Soft platform defaults. Polar product IDs live under Plans.
      </p>
      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      {saved && <p className="mt-3 text-sm text-[#1baf7a]">Saved.</p>}

      <div className="mt-6 max-w-md space-y-3 rounded-[20px] border border-[var(--color-stone)] p-5">
        <label className="block text-xs text-[var(--color-smoke)]">
          Free monthly tokens
          <input
            type="number"
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
            value={freeChars}
            onChange={(e) => {
              setFreeChars(e.target.value);
              setDirty(true);
              setSaved(false);
            }}
          />
        </label>
        <button
          type="button"
          className="rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm text-[var(--color-paper)]"
          onClick={async () => {
            try {
              await adminPutSetting("free_monthly_chars", freeChars);
              setDirty(false);
              setSaved(true);
              setTimeout(() => setSaved(false), 2000);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Save failed");
            }
          }}
        >
          Save
        </button>
      </div>

      <pre className="mt-8 overflow-auto rounded-[20px] bg-[var(--color-warm-taupe)] p-4 font-mono text-xs text-[var(--color-graphite)]">
        {JSON.stringify(visibleSettings, null, 2)}
      </pre>
    </div>
  );
}
