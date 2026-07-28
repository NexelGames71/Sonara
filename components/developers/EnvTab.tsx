"use client";

import { useCallback, useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { IonIcon } from "@/components/IonIcon";
import { listEnv, upsertEnv, deleteEnv, type EnvVar } from "@/lib/developers";

/** Developers → Environment variables: per-workspace key/value store. */
export function EnvTab() {
  const [rows, setRows] = useState<EnvVar[]>([]);
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    listEnv()
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, []);
  useEffect(() => reload(), [reload]);

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[var(--color-smoke)]">
        Store configuration and secrets for your workspace integrations.
      </p>
      <Card className="p-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!key.trim()) return;
            try {
              await upsertEnv(key.trim(), value);
              setKey("");
              setValue("");
              reload();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed");
            }
          }}
          className="flex flex-wrap gap-2"
        >
          <input
            value={key}
            onChange={(e) => setKey(e.target.value.toUpperCase())}
            placeholder="KEY_NAME"
            className="h-9 w-40 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 font-mono text-sm outline-none focus:border-[var(--color-ink)]"
          />
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="value"
            className="h-9 min-w-[180px] flex-1 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 text-sm outline-none focus:border-[var(--color-ink)]"
          />
          <button className="h-9 rounded-full bg-[var(--color-ink)] px-4 text-sm font-medium text-[var(--color-paper)]">
            Save
          </button>
        </form>
      </Card>
      {error && <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>}
      {rows.length === 0 ? (
        <Card className="p-4 text-sm text-[var(--color-smoke)]">No variables yet.</Card>
      ) : (
        <Card className="divide-y divide-[var(--color-stone)]">
          {rows.map((r) => (
            <div key={r.key} className="flex items-center gap-3 p-3">
              <code className="w-40 shrink-0 truncate font-mono text-[13px] text-[var(--color-ink)]">
                {r.key}
              </code>
              <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-[var(--color-graphite)]">
                {shown[r.key] ? r.value : "•".repeat(Math.min(r.value.length, 12) || 4)}
              </code>
              <button
                onClick={() => setShown((s) => ({ ...s, [r.key]: !s[r.key] }))}
                className="text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
                aria-label="Toggle visibility"
              >
                <IonIcon name={shown[r.key] ? "eye-off-outline" : "eye-outline"} size={16} />
              </button>
              <button
                onClick={async () => {
                  await deleteEnv(r.key);
                  reload();
                }}
                aria-label="Delete variable"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ember-orange)]"
              >
                <IonIcon name="trash-outline" size={15} />
              </button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
