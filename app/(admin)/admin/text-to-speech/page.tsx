"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { IonIcon } from "@/components/IonIcon";
import { adminGetTtsConfig, adminSaveTtsConfig } from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";
import { DEFAULT_TTS_CONFIG, type TtsConfig, type TtsPreset, type TtsModelOption } from "@/lib/tts-config";

/**
 * Admin → Text to Speech: edit the live TTS page (presets/chips, promo card,
 * placeholder, output formats, models, and which voice-setting controls show)
 * without touching code. Persists to the tts_page site config.
 */
export default function AdminTtsPage() {
  const [cfg, setCfg] = useState<TtsConfig>(DEFAULT_TTS_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    adminGetTtsConfig()
      .then((d) => {
        setCfg({ ...DEFAULT_TTS_CONFIG, ...(d.config as Partial<TtsConfig>) });
        setDirty(false);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  useAdminAutoRefresh(() => {
    if (!saving && !dirty) load(true);
  });

  function patch(p: Partial<TtsConfig>) {
    setCfg((c) => ({ ...c, ...p }));
    setDirty(true);
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await adminSaveTtsConfig(cfg as unknown as Record<string, unknown>);
      setDirty(false);
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="text-sm text-[var(--color-smoke)]">Loading…</div>;

  return (
    <div className="max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-[var(--color-ink)]">Text to Speech page</h1>
          <p className="mt-1 text-sm text-[var(--color-smoke)]">
            Edit the live editor at{" "}
            <Link href="/text-to-speech" target="_blank" className="underline">
              /text-to-speech
            </Link>
            . Changes apply on next load.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {saved && <span className="text-[13px] text-[var(--color-graphite)]">Saved ✓</span>}
          <button
            onClick={save}
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)] disabled:opacity-50"
          >
            <IonIcon name="save-outline" size={15} />
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      {error && <p className="mb-3 text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      <div className="space-y-6">
        {/* Basics */}
        <Section title="Editor basics">
          <Field label="Page title">
            <Text value={cfg.title} onChange={(v) => patch({ title: v })} />
          </Field>
          <Field label="Placeholder">
            <Textarea value={cfg.placeholder} onChange={(v) => patch({ placeholder: v })} rows={2} />
          </Field>
          <Field label="Max characters">
            <Text
              type="number"
              value={String(cfg.max_chars)}
              onChange={(v) => patch({ max_chars: Number(v) || 0 })}
            />
          </Field>
        </Section>

        {/* Promo */}
        <Section title="Promo card">
          <label className="flex items-center gap-2 text-[13px] text-[var(--color-graphite)]">
            <input
              type="checkbox"
              checked={cfg.promo.enabled}
              onChange={(e) => patch({ promo: { ...cfg.promo, enabled: e.target.checked } })}
            />
            Show promo card
          </label>
          <div className="grid gap-3 sm:grid-cols-[auto_1fr]">
            <Field label="Icon">
              <Text
                mono
                value={cfg.promo.icon}
                onChange={(v) => patch({ promo: { ...cfg.promo, icon: v } })}
                className="w-44"
              />
            </Field>
            <Field label="Title">
              <Text value={cfg.promo.title} onChange={(v) => patch({ promo: { ...cfg.promo, title: v } })} />
            </Field>
          </div>
          <Field label="Body">
            <Textarea value={cfg.promo.body} onChange={(v) => patch({ promo: { ...cfg.promo, body: v } })} rows={2} />
          </Field>
        </Section>

        {/* Presets */}
        <Section title="Preset chips" subtitle={`${cfg.presets.length} chips shown under “Get started with”`}>
          <div className="space-y-2">
            {cfg.presets.map((p, i) => (
              <PresetRow
                key={i}
                preset={p}
                first={i === 0}
                last={i === cfg.presets.length - 1}
                onChange={(np) => patch({ presets: cfg.presets.map((x, idx) => (idx === i ? np : x)) })}
                onMove={(dir) => {
                  const j = i + dir;
                  if (j < 0 || j >= cfg.presets.length) return;
                  const copy = [...cfg.presets];
                  [copy[i], copy[j]] = [copy[j], copy[i]];
                  patch({ presets: copy });
                }}
                onRemove={() => patch({ presets: cfg.presets.filter((_, idx) => idx !== i) })}
              />
            ))}
          </div>
          <button
            onClick={() => patch({ presets: [...cfg.presets, { icon: "sparkles-outline", label: "New preset", text: "" }] })}
            className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-[var(--color-stone)] px-3 text-[12px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)]"
          >
            <IonIcon name="add-outline" size={14} /> Add preset chip
          </button>
        </Section>

        {/* Output formats */}
        <Section title="Output formats" subtitle="One per line; the first is the default.">
          <Textarea
            value={cfg.output_formats.join("\n")}
            onChange={(v) => patch({ output_formats: v.split("\n").map((s) => s.trim()).filter(Boolean) })}
            rows={3}
            mono
          />
        </Section>

        {/* Models */}
        <Section title="Models" subtitle="value | label per line (value is the model id sent to the API).">
          <Textarea
            value={cfg.models.map((m) => `${m.value} | ${m.label}`).join("\n")}
            onChange={(v) =>
              patch({
                models: v
                  .split("\n")
                  .map((l) => l.trim())
                  .filter(Boolean)
                  .map((l) => {
                    const [value, label] = l.split("|");
                    return { value: (value || "").trim(), label: (label || value || "").trim() } as TtsModelOption;
                  }),
              })
            }
            rows={2}
            mono
          />
        </Section>

        {/* Toggles */}
        <Section title="Voice-setting controls" subtitle="Choose which sliders/toggles appear in the settings panel.">
          <div className="grid gap-2 sm:grid-cols-2">
            {([
              ["show_stability", "Stability slider"],
              ["show_similarity", "Similarity slider"],
              ["show_style", "Style Exaggeration slider"],
              ["show_speaker_boost", "Speaker boost toggle"],
              ["show_language_override", "Language Override toggle"],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-[13px] text-[var(--color-graphite)]">
                <input
                  type="checkbox"
                  checked={cfg[key]}
                  onChange={(e) => patch({ [key]: e.target.checked } as Partial<TtsConfig>)}
                />
                {label}
              </label>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}

// --- pieces ----------------------------------------------------------------
function PresetRow({
  preset, first, last, onChange, onMove, onRemove,
}: {
  preset: TtsPreset;
  first: boolean;
  last: boolean;
  onChange: (p: TtsPreset) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] p-2.5">
      <div className="mb-2 flex items-center gap-2">
        <Text mono value={preset.icon} onChange={(v) => onChange({ ...preset, icon: v })} className="w-40" placeholder="icon-name" />
        <Text value={preset.label} onChange={(v) => onChange({ ...preset, label: v })} placeholder="Chip label" />
        <div className="flex items-center gap-0.5">
          <Ico name="chevron-up-outline" disabled={first} onClick={() => onMove(-1)} />
          <Ico name="chevron-down-outline" disabled={last} onClick={() => onMove(1)} />
          <Ico name="trash-outline" danger onClick={onRemove} />
        </div>
      </div>
      <Textarea value={preset.text} onChange={(v) => onChange({ ...preset, text: v })} rows={2} placeholder="Text inserted when the chip is clicked" />
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4">
      <div className="mb-3">
        <div className="text-sm font-semibold text-[var(--color-ink)]">{title}</div>
        {subtitle && <div className="mt-0.5 text-[12px] text-[var(--color-smoke)]">{subtitle}</div>}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">{label}</span>
      {children}
    </label>
  );
}

function Text({ value, onChange, placeholder, mono, type = "text", className = "" }: { value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean; type?: string; className?: string }) {
  return (
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)] ${mono ? "font-mono text-[12.5px]" : ""} ${className}`}
    />
  );
}

function Textarea({ value, onChange, rows = 3, placeholder, mono }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; mono?: boolean }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      className={`w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 py-2 text-sm outline-none focus:border-[var(--color-ink)] ${mono ? "font-mono text-[12.5px]" : ""}`}
    />
  );
}

function Ico({ name, onClick, disabled, danger }: { name: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex h-7 w-7 items-center justify-center rounded-lg disabled:opacity-30 ${danger ? "text-[var(--color-smoke)] hover:text-[var(--color-ember-orange)]" : "text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"}`}
    >
      <IonIcon name={name} size={15} />
    </button>
  );
}
