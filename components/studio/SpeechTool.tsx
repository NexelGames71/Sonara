"use client";

import { ModelPicker } from "./ModelPicker";
import { VoicePicker } from "./VoicePicker";
import { IonIcon } from "../IonIcon";
import type { Voice } from "@/lib/api";

export function SpeechTool({
  text,
  onTextChange,
  maxChars = 5000,
  voices,
  selectedVoice,
  onSelectedChange,
  speed,
  onSpeedChange,
  model,
  onModelChange,
  loading,
  onGenerate,
}: {
  text: string;
  onTextChange: (t: string) => void;
  maxChars?: number;
  voices: Voice[];
  selectedVoice?: Voice;
  onSelectedChange: (id: string) => void;
  speed: number;
  onSpeedChange: (s: number) => void;
  model: string;
  onModelChange: (m: string) => void;
  loading: boolean;
  onGenerate: () => void;
}) {
  const charCount = text.length;
  const canSubmit = !loading && text.trim().length > 0 && !!selectedVoice;

  return (
    <>
      <div className="px-4 pb-3 pt-4">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Text to speech
            </h2>
            <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
              Write or paste text, choose a voice, then generate WAV audio.
            </p>
          </div>
          <span className="hidden rounded-full border border-[var(--color-line)] px-3 py-1 text-xs text-[var(--color-ink-muted)] sm:inline">
            WAV output
          </span>
        </div>

        <textarea
          value={text}
          onChange={(e) => onTextChange(e.target.value.slice(0, maxChars))}
          rows={7}
          placeholder="Type narration, a product line, an assistant response, or a scene opener..."
          className="min-h-[280px] w-full resize-none rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-5 py-4 text-[15px] leading-7 text-[var(--color-ink)] outline-none placeholder:text-[var(--color-smoke)] focus:border-[var(--color-ink)]"
        />
      </div>

      <div className="flex flex-col gap-3 border-t border-[var(--color-stone)] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          {voices.length > 0 && (
            <VoicePicker
              voices={voices}
              value={selectedVoice?.id ?? ""}
              onChange={onSelectedChange}
            />
          )}

          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--color-ink-muted)]">Speed</span>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={speed}
              onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
              className="w-24 accent-[var(--color-clay)]"
            />
            <span className="w-10 text-xs font-mono text-[var(--color-ink-soft)]">
              {speed.toFixed(2)}x
            </span>
          </div>

          <ModelPicker value={model} onChange={onModelChange} />
        </div>

        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <span className="text-xs text-[var(--color-smoke)]">
            {charCount.toLocaleString()} / {maxChars.toLocaleString()} tokens
          </span>
          <button
            type="button"
            onClick={onGenerate}
            disabled={!canSubmit}
            className="flex h-10 items-center gap-2 rounded-full bg-[var(--color-ink)] px-5 text-sm font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Generating...
              </>
            ) : (
              <>
                Generate
                <IonIcon name="arrow-up-outline" size={16} />
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
}
