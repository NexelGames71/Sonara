"use client";

import { IonIcon } from "../IonIcon";

/**
 * VoiceIsolatorTool — "Remove background noise and isolate clean
 * speech" panel. Currently disabled (Isolate voice button).
 */
export function VoiceIsolatorTool() {
  return (
    <div className="p-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-cream-deep)] text-[var(--color-ink)]">
          <IonIcon name="headset" size={22} />
        </div>
        <div>
          <h3 className="font-display text-lg text-[var(--color-ink)]">
            Voice Isolator
          </h3>
          <p className="text-xs text-[var(--color-ink-soft)]">
            Remove background noise and isolate clean speech
          </p>
        </div>
      </div>
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-line)] bg-[var(--color-cream)] px-6 py-10 text-center transition-colors hover:border-[var(--color-clay)]">
        <IonIcon name="cloud-upload-outline" size={32} />
        <span className="mt-3 text-sm font-medium text-[var(--color-ink)]">
          Drop an audio file or click to upload
        </span>
        <span className="mt-1 text-xs text-[var(--color-ink-muted)]">
          WAV, MP3, FLAC — up to 25 MB
        </span>
        <input type="file" accept="audio/*" className="hidden" />
      </label>
      <div className="mt-5 flex items-center justify-end">
        <button
          disabled
          className="flex items-center gap-2 rounded-full bg-[var(--color-clay)] px-6 py-2.5 text-sm font-medium text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Isolate voice
        </button>
      </div>
    </div>
  );
}
