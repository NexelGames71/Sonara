"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FlagIcon } from "./FlagIcon";
import { IonIcon } from "./IonIcon";
import { previewUrl, type Voice } from "@/lib/api";
import { flagForVoice, languageMeta } from "@/lib/voiceMeta";

/**
 * FeaturedVoiceRow — a wider 2-up hero row used for the "Trending" category.
 * Each card has a larger orb, a one-line tagline, and inline play controls.
 * On mobile it collapses to a single-column stack.
 *
 * The right-side clay play button is a distinct visual from
 * PlayOverlayButton (used in VoiceCard), so it owns its own audio state
 * rather than forcing a shared primitive that would drift.
 */
export function FeaturedVoiceRow({
  voices,
  previewingId,
  onPreview,
}: {
  voices: Voice[];
  previewingId?: string | null;
  onPreview?: (voice: Voice) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {voices.slice(0, 2).map((v) => (
        <FeaturedCard
          key={v.id}
          voice={v}
          previewing={previewingId === v.id}
          onPreview={onPreview}
        />
      ))}
    </div>
  );
}

function FeaturedCard({
  voice,
  previewing = false,
  onPreview,
}: {
  voice: Voice;
  previewing?: boolean;
  onPreview?: (voice: Voice) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lang = languageMeta(voice.language);
  const flag = flagForVoice(voice.language, voice.accent);
  const previewable = voice.has_preview;

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) a.play().catch(() => setPlaying(false));
    else a.pause();
  }, [playing]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  return (
    <div className="group relative overflow-hidden rounded-3xl border border-[var(--color-line)] bg-[var(--color-paper)] p-6 transition-all hover:border-[var(--color-taupe)] hover:shadow-[var(--shadow-soft)]">
      <Link
        href={`/voices/${voice.id}`}
        aria-label={`Open ${voice.name} details`}
        className="absolute inset-0 z-0 rounded-3xl"
      />

      <div className="relative z-10 flex items-center gap-5">
        <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full">
          <video
            loop
            muted
            playsInline
            preload="none"
            className="h-full w-full rounded-full object-cover opacity-95"
          >
            <source src="/videos/sonara-icon-animated.webm" type="video/webm" />
            <source src="/sonara-icon-animated.mp4" type="video/mp4" />
          </video>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-[var(--color-taupe-deep)]">
            <IonIcon name="flame" size={12} />
            <span>Trending</span>
          </div>
          <h3 className="font-display mt-1 text-2xl leading-tight text-[var(--color-ink)]">
            {voice.name}
          </h3>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)]">
            <FlagIcon country={flag} label={`${lang.label} flag`} />
            <span>{lang.label}</span>
            <span className="opacity-50">·</span>
            <span>{voice.gender}</span>
            {voice.accent ? (
              <>
                <span className="opacity-50">·</span>
                <span>{voice.accent}</span>
              </>
            ) : null}
          </div>
        </div>
        {previewable && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (onPreview) onPreview(voice);
              else setPlaying((p) => !p);
            }}
            aria-label={
              onPreview
                ? previewing
                  ? `Pause ${voice.name} preview`
                  : `Play ${voice.name} preview`
                : playing
                ? `Pause ${voice.name} preview`
                : `Play ${voice.name} preview`
            }
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-clay)] text-white transition-transform hover:scale-105"
          >
            <IonIcon name={(onPreview ? previewing : playing) ? "pause" : "play"} size={18} />
            {!onPreview && (
              <audio
                ref={audioRef}
                src={previewUrl(voice.id)}
                onEnded={() => setPlaying(false)}
                preload="none"
              />
            )}
          </button>
        )}
      </div>

      <p className="relative z-10 mt-5 line-clamp-2 text-sm leading-relaxed text-[var(--color-ink-soft)]">
        {voice.description}
      </p>

      {voice.tags.length > 0 && (
        <div className="relative z-10 mt-4 flex flex-wrap gap-1.5">
          {voice.tags.slice(0, 3).map((t) => (
            <span
              key={t}
              className="rounded-full border border-[var(--color-line)] bg-[var(--color-cream)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--color-ink-soft)]"
            >
              {t}
            </span>
          ))}
        </div>
      )}

      <div className="relative z-10 mt-5 flex items-center justify-between border-t border-[var(--color-line)] pt-3 text-xs">
        <span className="text-[var(--color-ink-muted)]">Open details</span>
        <IonIcon
          name="arrow-forward-outline"
          size={14}
          className="text-[var(--color-ink-soft)] transition-transform group-hover:translate-x-0.5"
        />
      </div>
    </div>
  );
}
