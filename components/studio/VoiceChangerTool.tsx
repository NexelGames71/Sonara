"use client";

import { IonIcon } from "../IonIcon";
import { VoiceAvatar } from "../VoiceAvatar";
import type { Voice } from "@/lib/api";

/**
 * VoiceChangerTool — "Upload audio and transform" panel. Currently
 * disabled (Convert voice button), but rendered so the studio tab
 * has a body.
 */
export function VoiceChangerTool({
  selectedVoice,
}: {
  selectedVoice?: Voice;
}) {
  return (
    <div className="p-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-cream-deep)] text-[var(--color-ink)]">
          <IonIcon name="people" size={22} />
        </div>
        <div>
          <h3 className="font-display text-lg text-[var(--color-ink)]">
            Voice Changer
          </h3>
          <p className="text-xs text-[var(--color-ink-soft)]">
            Upload audio and transform it with any voice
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
      <div className="mt-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <VoiceAvatar
            name={selectedVoice?.name || "Select voice"}
            icon={selectedVoice?.avatar_icon}
            palette={selectedVoice?.avatar_palette}
            imageUrl={selectedVoice?.avatar_image_url}
            verified={selectedVoice?.verified}
            size="sm"
          />
          <span className="text-sm font-medium text-[var(--color-ink)]">
            {selectedVoice?.name || "Select voice"}
          </span>
        </div>
        <button
          disabled
          className="flex items-center gap-2 rounded-full bg-[var(--color-clay)] px-6 py-2.5 text-sm font-medium text-white transition-all hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Convert voice
        </button>
      </div>
    </div>
  );
}
