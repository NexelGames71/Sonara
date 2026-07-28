"use client";

import { IonIcon } from "../IonIcon";

export type ToolId = "speech" | "changer" | "isolator";

const TOOLS: { id: ToolId; label: string; icon: string }[] = [
  { id: "speech", label: "Speech", icon: "mic" },
  { id: "changer", label: "Voice Changer", icon: "people" },
  { id: "isolator", label: "Voice Isolator", icon: "headset" },
];

/**
 * ComposerCard — the rounded white card that holds the active studio
 * tool. Renders the three tool-pill buttons at the top, the active
 * tool body via `children`, and the optional error banner at the
 * bottom.
 */
export function ComposerCard({
  tool,
  onToolChange,
  error,
  children,
}: {
  tool: ToolId;
  onToolChange: (t: ToolId) => void;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] shadow-[var(--shadow-subtle)]">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--color-stone)] px-3 py-2.5">
        {TOOLS.map((t) => (
          <button
            type="button"
            key={t.id}
            onClick={() => onToolChange(t.id)}
            aria-pressed={tool === t.id}
            className={`flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors ${
              tool === t.id
                ? "bg-[var(--color-warm-taupe)] text-[var(--color-ink)]"
                : "text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"
            }`}
          >
            <IonIcon name={t.icon} size={14} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {children}

      {/* Error banner */}
      {error && (
        <div className="mx-6 mb-6 rounded-xl border border-[var(--color-ember-orange)]/30 bg-[var(--color-ember-orange)]/5 px-4 py-3 text-sm text-[var(--color-ember-orange)]">
          {error}
        </div>
      )}
    </div>
  );
}
