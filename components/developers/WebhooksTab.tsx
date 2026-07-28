"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, Badge, Switch } from "@/components/ui";
import { IonIcon } from "@/components/IonIcon";
import {
  listWebhooks,
  createWebhook,
  updateWebhook,
  deleteWebhook,
  testWebhook,
  type Webhook,
} from "@/lib/developers";

/** Developers → Webhooks: register endpoints, subscribe events, test, delete. */
export function WebhooksTab() {
  const [hooks, setHooks] = useState<Webhook[]>([]);
  const [events, setEvents] = useState<string[]>([]);
  const [url, setUrl] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const d = await listWebhooks();
      setHooks(d.webhooks);
      setEvents(d.events);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;
    setError(null);
    try {
      const w = await createWebhook(url.trim(), picked);
      setRevealed((r) => ({ ...r, [w.id]: w.secret }));
      setUrl("");
      setPicked([]);
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create webhook");
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-[13px] text-[var(--color-smoke)]">
        Receive signed event POSTs. Verify with{" "}
        <code className="font-mono">HMAC-SHA256(secret, body)</code> in the{" "}
        <code className="font-mono">X-Sonara-Signature</code> header.
      </p>

      <Card className="p-4">
        <form onSubmit={onCreate} className="space-y-3">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-app.com/webhooks/sonara"
            className="h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 text-sm outline-none focus:border-[var(--color-ink)]"
          />
          <div className="flex flex-wrap gap-2">
            {events.map((ev) => {
              const on = picked.includes(ev);
              return (
                <button
                  key={ev}
                  type="button"
                  onClick={() =>
                    setPicked((p) => (on ? p.filter((x) => x !== ev) : [...p, ev]))
                  }
                  className={`rounded-full border px-2.5 py-1 text-[12px] font-medium ${
                    on
                      ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]"
                      : "border-[var(--color-stone)] text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]"
                  }`}
                >
                  {ev}
                </button>
              );
            })}
          </div>
          <button className="h-9 rounded-full bg-[var(--color-ink)] px-4 text-sm font-medium text-[var(--color-paper)]">
            Add webhook
          </button>
        </form>
      </Card>

      {error && <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      {hooks.length === 0 ? (
        <Card className="p-4 text-sm text-[var(--color-smoke)]">No webhooks yet.</Card>
      ) : (
        <div className="space-y-3">
          {hooks.map((w) => (
            <WebhookRow
              key={w.id}
              hook={w}
              revealedSecret={revealed[w.id]}
              onChanged={reload}
              onError={setError}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function WebhookRow({
  hook,
  revealedSecret,
  onChanged,
  onError,
}: {
  hook: Webhook;
  revealedSecret?: string;
  onChanged: () => Promise<void>;
  onError: (m: string) => void;
}) {
  const [testResult, setTestResult] = useState<string | null>(null);
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate font-mono text-[13px] text-[var(--color-ink)]">
            {hook.url}
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {hook.events.length === 0 ? (
              <Badge tone="soft">all events</Badge>
            ) : (
              hook.events.map((e) => (
                <Badge key={e} tone="soft">
                  {e}
                </Badge>
              ))
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Switch
            checked={hook.enabled}
            label="Enabled"
            onChange={async (next) => {
              await updateWebhook(hook.id, { enabled: next });
              await onChanged();
            }}
          />
          <button
            onClick={async () => {
              try {
                const r = await testWebhook(hook.id);
                setTestResult(
                  r.status === "success"
                    ? `✓ ${r.status_code}`
                    : `✗ ${r.status_code ?? ""} ${r.error ?? ""}`
                );
                await onChanged();
              } catch (e) {
                onError(e instanceof Error ? e.message : "Test failed");
              }
            }}
            className="rounded-full border border-[var(--color-stone)] px-2.5 py-1 text-[12px] font-medium text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]"
          >
            Send test
          </button>
          <button
            onClick={async () => {
              await deleteWebhook(hook.id);
              await onChanged();
            }}
            aria-label="Delete webhook"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ember-orange)]"
          >
            <IonIcon name="trash-outline" size={15} />
          </button>
        </div>
      </div>
      {revealedSecret && (
        <div className="mt-2 rounded-lg bg-[var(--color-warm-taupe)] p-2.5 text-[12px]">
          <span className="text-[var(--color-smoke)]">Signing secret (shown once): </span>
          <code className="break-all font-mono text-[var(--color-ink)]">{revealedSecret}</code>
        </div>
      )}
      {!revealedSecret && (
        <div className="mt-2 font-mono text-[11px] text-[var(--color-smoke)]">
          secret {hook.secret}
        </div>
      )}
      {testResult && (
        <div className="mt-1 text-[12px] text-[var(--color-graphite)]">
          Test delivery: {testResult}
        </div>
      )}
    </Card>
  );
}
