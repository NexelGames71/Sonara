"use client";

import { useCallback, useEffect, useState } from "react";
import { Switch } from "@/components/ui";
import { IonIcon } from "@/components/IonIcon";
import {
  listAlerts,
  createAlert,
  updateAlert,
  deleteAlert,
  type Alert,
} from "@/lib/developers";
import { ChartCard } from "./charts";

const ALERT_LABELS: Record<string, string> = {
  quota_threshold: "Usage quota threshold",
  generation_failed: "Generation failure",
};
const ALERT_ICON: Record<string, string> = {
  quota_threshold: "speedometer-outline",
  generation_failed: "alert-circle-outline",
};
const CHANNEL_ICON: Record<string, string> = {
  email: "mail-outline",
  webhook: "git-network-outline",
};

/** Developers → Alerts: usage-threshold / failure rules with channel + toggle. */
export function AlertsTab() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [kinds, setKinds] = useState<string[]>([]);
  const [kind, setKind] = useState("quota_threshold");
  const [threshold, setThreshold] = useState(80);
  const [channel, setChannel] = useState("email");
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const d = await listAlerts();
      setAlerts(d.alerts);
      setKinds(d.kinds);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);

  const active = alerts.filter((a) => a.enabled).length;

  return (
    <div className="space-y-4">
      <ChartCard
        title="Create alert"
        right={
          <span className="text-[12px] text-[var(--color-smoke)]">
            {active} active · {alerts.length} total
          </span>
        }
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            try {
              await createAlert(kind, threshold, channel);
              await reload();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed");
            }
          }}
          className="grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-end"
        >
          <Field label="When">
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]"
            >
              {kinds.map((k) => (
                <option key={k} value={k}>
                  {ALERT_LABELS[k] ?? k}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Threshold">
            <div className="flex h-9 items-center rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2">
              <input
                type="number"
                min={1}
                max={100}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value) || 1)}
                className="w-12 bg-transparent text-sm outline-none"
              />
              <span className="text-xs text-[var(--color-smoke)]">%</span>
            </div>
          </Field>
          <Field label="Notify via">
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]"
            >
              <option value="email">Email</option>
              <option value="webhook">Webhook</option>
            </select>
          </Field>
          <button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-sm font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90">
            <IonIcon name="add-outline" size={16} />
            Add alert
          </button>
        </form>
      </ChartCard>

      {error && <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      {alerts.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--color-stone)] p-8 text-center">
          <IonIcon
            name="notifications-off-outline"
            size={22}
            className="text-[var(--color-ash)]"
          />
          <div className="mt-2 text-sm text-[var(--color-smoke)]">
            No alerts configured. Add one above to get notified about usage and failures.
          </div>
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-stone)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)]">
          {alerts.map((a) => (
            <div key={a.id} className="flex items-center gap-3 p-4">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  a.enabled
                    ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                    : "bg-[var(--color-warm-taupe)] text-[var(--color-ash)]"
                }`}
              >
                <IonIcon name={ALERT_ICON[a.kind] ?? "notifications-outline"} size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[var(--color-ink)]">
                  {ALERT_LABELS[a.kind] ?? a.kind}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--color-smoke)]">
                  at {a.threshold_pct}%
                  <span className="text-[var(--color-ash)]">·</span>
                  <IonIcon name={CHANNEL_ICON[a.channel] ?? "send-outline"} size={12} />
                  {a.channel}
                </div>
              </div>
              <Switch
                checked={a.enabled}
                onChange={async (next) => {
                  await updateAlert(a.id, { enabled: next });
                  await reload();
                }}
              />
              <button
                onClick={async () => {
                  await deleteAlert(a.id);
                  await reload();
                }}
                aria-label="Delete alert"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ember-orange)]"
              >
                <IonIcon name="trash-outline" size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">
        {label}
      </span>
      {children}
    </label>
  );
}
