"use client";

import { IonIcon } from "../IonIcon";
import type { Voice } from "@/lib/api";

/**
 * StudioVoiceLibrary — the "view === 'voice'" grid of voices inside
 * the studio. Each tile is a 2-row block (avatar + name/description)
 * and selecting one returns to the composer with that voice.
 */
export function StudioVoiceLibrary({
  voices,
  selectedId,
  onSelect,
}: {
  voices: Voice[];
  selectedId: string;
  onSelect: (v: Voice) => void;
}) {
  return (
    <div>
      <div className="mb-6">
        <h2 className="font-display text-2xl text-[var(--color-ink)]">
          Voice Library
        </h2>
        <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
          Browse and select from your available voices.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {voices.length === 0 && (
          <div className="col-span-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-10 text-center text-sm text-[var(--color-ink-soft)]">
            No voices available. Make sure the API is running.
          </div>
        )}
        {voices.map((v) => {
          const isSelected = v.id === selectedId;
          return (
            <button
              key={v.id}
              onClick={() => onSelect(v)}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
                isSelected
                  ? "border-[var(--color-clay)] bg-[var(--color-cream-deep)]"
                  : "border-[var(--color-line)] bg-[var(--color-paper)] hover:border-[var(--color-taupe)]"
              }`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-clay)] text-base font-medium text-white">
                {v.name[0]}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-[var(--color-ink)]">
                  {v.name}
                </div>
                <div className="truncate text-xs text-[var(--color-ink-soft)]">
                  {v.description || v.id}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
