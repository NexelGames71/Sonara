"use client";

import { useRef, useState } from "react";
import { IonIcon } from "@/components/IonIcon";
import { useRequireAuth } from "@/lib/require-auth";
import { isolateVoice } from "@/lib/api";

const MAX_MB = 25;
const SUPPORTED_AUDIO_RE = /\.(wav|mp3|flac)$/i;

export default function VoiceIsolatorPage() {
  const { requireAuth } = useRequireAuth();
  const [file, setFile] = useState<File | null>(null);
  const [origUrl, setOrigUrl] = useState<string | null>(null);
  const [cleanUrl, setCleanUrl] = useState<string | null>(null);
  const [strength, setStrength] = useState(0.9);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  function pick(f: File | null) {
    setError(null);
    setCleanUrl((u) => {
      if (u) URL.revokeObjectURL(u);
      return null;
    });
    if (!f) return;
    if (!SUPPORTED_AUDIO_RE.test(f.name)) {
      setError("Please choose a WAV, MP3, or FLAC audio file.");
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setError(`File is too large (max ${MAX_MB} MB).`);
      return;
    }
    setFile(f);
    setOrigUrl((u) => {
      if (u) URL.revokeObjectURL(u);
      return URL.createObjectURL(f);
    });
  }

  const run = requireAuth(async () => {
    if (!file || busy) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await isolateVoice(file, strength);
      setCleanUrl((u) => {
        if (u) URL.revokeObjectURL(u);
        return URL.createObjectURL(blob);
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Isolation failed");
    } finally {
      setBusy(false);
    }
  });

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-6">
        <h1 className="font-display text-3xl text-[var(--color-ink)]">Voice Isolator</h1>
        <p className="mt-1 text-sm text-[var(--color-smoke)]">
          Upload a recording and remove background noise to leave clean, isolated speech.
        </p>
      </header>

      {/* Upload */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files?.[0] ?? null);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-[var(--radius-card)] border-2 border-dashed px-6 py-10 text-center transition-colors ${
          dragging ? "border-[var(--color-ink)] bg-[var(--color-warm-taupe)]/50" : "border-[var(--color-stone)] hover:border-[var(--color-ink)]"
        }`}
      >
        <IonIcon name="cloud-upload-outline" size={30} className="text-[var(--color-graphite)]" />
        <div className="mt-3 text-sm font-medium text-[var(--color-ink)]">
          {file ? file.name : "Drop an audio file or click to upload"}
        </div>
        <div className="mt-1 text-xs text-[var(--color-smoke)]">
          {file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : `WAV, MP3, FLAC — up to ${MAX_MB} MB`}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".wav,.mp3,.flac,audio/wav,audio/mpeg,audio/flac"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
        />
      </div>

      {error && <p className="mt-3 text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      {file && (
        <>
          {origUrl && (
            <div className="mt-4">
              <div className="mb-1.5 text-[12px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">Original</div>
              <audio src={origUrl} controls className="h-10 w-full" />
            </div>
          )}

          {/* Strength */}
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-[13px]">
              <span className="font-medium text-[var(--color-ink)]">Noise reduction</span>
              <span className="tabular-nums text-[var(--color-smoke)]">{Math.round(strength * 100)}%</span>
            </div>
            <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--color-smoke)]">
              <span>Gentle</span>
              <span>Aggressive</span>
            </div>
            <input
              type="range"
              min={0.3}
              max={1}
              step={0.05}
              value={strength}
              onChange={(e) => setStrength(Number(e.target.value))}
              className="w-full accent-[var(--color-ink)]"
            />
          </div>

          <button
            onClick={run}
            disabled={busy}
            className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] text-sm font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Isolating…
              </>
            ) : (
              <>
                <IonIcon name="sparkles-outline" size={16} />
                Isolate voice
              </>
            )}
          </button>
        </>
      )}

      {/* Result */}
      {cleanUrl && (
        <div className="mt-6 rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4">
          <div className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-[var(--color-ink)]">
            <IonIcon name="checkmark-circle" size={16} className="text-[#1baf7a]" />
            Isolated speech
          </div>
          <audio src={cleanUrl} controls autoPlay className="h-10 w-full" />
          <a
            href={cleanUrl}
            download={`isolated_${(file?.name || "audio").replace(/\.[^.]+$/, "")}.wav`}
            className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--color-stone)] px-4 text-[13px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
          >
            <IonIcon name="download-outline" size={15} />
            Download WAV
          </a>
        </div>
      )}

      <p className="mt-6 text-[12px] leading-relaxed text-[var(--color-smoke)]">
        Works best on steady background noise (hiss, hum, room tone, fan). Heavy music under
        speech may only be partially reduced.
      </p>
    </div>
  );
}
