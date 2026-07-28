"use client";

import { useCallback, useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { IonIcon } from "@/components/IonIcon";
import { fetchApiKeys, createApiKey, revokeApiKey, type ApiKeyRow } from "@/lib/api";

// Only Sonara-supported, auth-enforced scopes are offered.
const SCOPES: { id: string; label: string; short: string; color: string; desc: string }[] = [
  { id: "text_to_speech", label: "Text to Speech", short: "TTS", color: "#0447ff", desc: "Generate speech from text" },
  { id: "voice_isolator", label: "Voice Isolator", short: "Isolator", color: "#1baf7a", desc: "Remove background noise" },
  { id: "history", label: "History", short: "History", color: "#eda100", desc: "Read your generation history" },
  { id: "usage", label: "Usage", short: "Usage", color: "#a855f7", desc: "Read usage and quota" },
];

const EXPIRY_OPTIONS: { label: string; days: number | null }[] = [
  { label: "Never", days: null },
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "60 days", days: 60 },
  { label: "90 days", days: 90 },
  { label: "1 year", days: 365 },
];

/** Developers → API Keys: list, create (scoped, via drawer), revoke. */
export function ApiKeysTab() {
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  const reload = useCallback(() => {
    fetchApiKeys()
      .then(setKeys)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load keys"));
  }, []);
  useEffect(() => reload(), [reload]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-lg text-[13px] text-[var(--color-smoke)]">
          A key lets you call the Sonara API. Authenticate with{" "}
          <code className="font-mono">Authorization: Bearer sk_…</code>. Restrict a key to
          only the endpoints it needs.
        </p>
        <button
          onClick={() => setDrawer(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)] hover:opacity-90"
        >
          <IonIcon name="add-outline" size={16} />
          Create API key
        </button>
      </div>

      {created && (
        <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-warm-taupe)] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] text-[var(--color-smoke)]">
              Copy this key now — it won&apos;t be shown again.
            </span>
            <button onClick={() => setCreated(null)} className="text-[var(--color-ash)] hover:text-[var(--color-ink)]">
              <IonIcon name="close-outline" size={16} />
            </button>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <code className="block flex-1 break-all font-mono text-[13px] text-[var(--color-ink)]">{created}</code>
            <button
              onClick={() => navigator.clipboard?.writeText(created).catch(() => {})}
              className="shrink-0 rounded-lg border border-[var(--color-stone)] px-2.5 py-1 text-[12px] hover:border-[var(--color-ink)]"
            >
              Copy
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      {keys.length === 0 ? (
        <Card className="p-4 text-sm text-[var(--color-smoke)]">No keys yet.</Card>
      ) : (
        <Card className="divide-y divide-[var(--color-stone)]">
          {keys.map((k) => (
            <div key={k.id} className="flex items-center gap-3 p-4">
              <IonIcon name="key-outline" size={18} className="shrink-0 text-[var(--color-smoke)]" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[var(--color-ink)]">{k.name}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--color-smoke)]">
                  <span className="font-mono">{k.prefix}••••</span>
                  <span className="text-[var(--color-ash)]">·</span>
                  <ScopeChips scopes={k.scopes} />
                  {k.expires_at && (
                    <span className="rounded-full border border-[var(--color-stone)] px-2 py-0.5 text-[11px]">
                      expires {new Date(k.expires_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={async () => {
                  if (!confirm(`Revoke “${k.name}”? Apps using it will stop working.`)) return;
                  await revokeApiKey(k.id);
                  reload();
                }}
                aria-label="Revoke key"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ember-orange)]"
              >
                <IonIcon name="trash-outline" size={15} />
              </button>
            </div>
          ))}
        </Card>
      )}

      {drawer && (
        <CreateKeyDrawer
          onClose={() => setDrawer(false)}
          onCreated={(key) => {
            setCreated(key);
            setDrawer(false);
            reload();
          }}
        />
      )}
    </div>
  );
}

function ScopeChips({ scopes }: { scopes: string[] }) {
  if (!scopes || scopes.length === 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-ink)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-ink)]">
        <IonIcon name="checkmark-outline" size={11} />
        Full access
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {scopes.map((s) => {
        const meta = SCOPES.find((x) => x.id === s);
        return (
          <span
            key={s}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--color-warm-taupe)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-graphite)]"
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta?.color ?? "#888" }} />
            {meta?.short ?? s}
          </span>
        );
      })}
    </span>
  );
}

function CreateKeyDrawer({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (key: string) => void;
}) {
  const [name, setName] = useState("New key");
  const [expiryDays, setExpiryDays] = useState<number | null>(null);
  const [restricted, setRestricted] = useState(false);
  const [granted, setGranted] = useState<Record<string, boolean>>(
    Object.fromEntries(SCOPES.map((s) => [s.id, true]))
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const scopes = restricted ? SCOPES.filter((s) => granted[s.id]).map((s) => s.id) : [];
      const row = await createApiKey({
        name: name.trim() || "New key",
        restricted,
        scopes,
        expires_in_days: expiryDays,
      });
      if (row.key) onCreated(row.key);
      else onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create key");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-[var(--color-eggshell)] shadow-[var(--shadow-lift)]">
        {/* Header */}
        <div className="flex items-center gap-2 border-b border-[var(--color-stone)] px-5 py-3.5">
          <IonIcon name="key-outline" size={18} className="text-[var(--color-graphite)]" />
          <span className="font-display text-lg text-[var(--color-ink)]">Create API Key</span>
          <button onClick={onClose} className="ml-auto text-[var(--color-ash)] hover:text-[var(--color-ink)]">
            <IonIcon name="close-outline" size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <Field label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 text-sm outline-none focus:border-[var(--color-ink)]"
            />
          </Field>

          <Field label="Expire after">
            <select
              value={String(expiryDays ?? "")}
              onChange={(e) => setExpiryDays(e.target.value ? Number(e.target.value) : null)}
              className="h-10 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]"
            >
              {EXPIRY_OPTIONS.map((o) => (
                <option key={o.label} value={o.days ?? ""}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-[13px] font-medium text-[var(--color-ink)]">Restrict Key</div>
              <div className="text-[12px] text-[var(--color-smoke)]">
                Limit this key to specific endpoints.
              </div>
            </div>
            <Toggle checked={restricted} onChange={setRestricted} />
          </div>

          {restricted && (
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-smoke)]">
                Endpoints
              </div>
              <div className="divide-y divide-[var(--color-stone)] rounded-[var(--radius-card)] border border-[var(--color-stone)]">
                {SCOPES.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 px-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium text-[var(--color-ink)]">{s.label}</div>
                      <div className="truncate text-[12px] text-[var(--color-smoke)]">{s.desc}</div>
                    </div>
                    <div className="flex gap-1 rounded-full border border-[var(--color-stone)] p-0.5">
                      <AccessBtn active={!granted[s.id]} onClick={() => setGranted((g) => ({ ...g, [s.id]: false }))}>
                        No Access
                      </AccessBtn>
                      <AccessBtn active={granted[s.id]} onClick={() => setGranted((g) => ({ ...g, [s.id]: true }))}>
                        Access
                      </AccessBtn>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[12px] text-[var(--color-smoke)]">
                Voice and model listings are public and always readable — they don&apos;t need a scope.
              </p>
            </div>
          )}

          {error && <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[var(--color-stone)] px-5 py-3">
          <button onClick={onClose} className="inline-flex h-9 items-center rounded-full px-4 text-[13px] font-medium text-[var(--color-smoke)] hover:text-[var(--color-ink)]">
            Cancel
          </button>
          <button
            onClick={create}
            disabled={busy}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)] hover:opacity-90 disabled:opacity-50"
          >
            {busy ? "Creating…" : "Create Key"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-[var(--color-ink)]">{label}</span>
      {children}
    </label>
  );
}

function AccessBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors ${
        active ? "bg-[var(--color-ink)] text-[var(--color-paper)]" : "text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
      }`}
    >
      {children}
    </button>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-[var(--color-ink)]" : "bg-[var(--color-ash)]/50"
      }`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${checked ? "translate-x-[18px]" : "translate-x-0.5"}`} />
    </button>
  );
}
