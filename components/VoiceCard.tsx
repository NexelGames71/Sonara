"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { FlagIcon } from "./FlagIcon";
import { IonIcon } from "./IonIcon";
import { VoiceAvatar } from "./VoiceAvatar";
import { PlayOverlayButton } from "./audio/PlayOverlayButton";
import {
  previewUrl,
  setVoiceFavorite,
  trackPageEvent,
  type Voice,
} from "@/lib/api";
import { flagForVoice, languageMeta } from "@/lib/voiceMeta";

/**
 * VoiceCard — compact horizontal entry for the /voices grid, modeled on the
 * ElevenLabs voice list: a rounded-square avatar (with hover play + verified
 * badge), the name, a one-word category, and the language row. No boxy border
 * — the whole entry lights up on hover.
 */
export function VoiceCard({
  voice,
  href,
  showCategory = true,
  favorite = false,
  onFavoriteChange,
  previewing = false,
  onPreview,
}: {
  voice: Voice;
  href?: string;
  showCategory?: boolean;
  favorite?: boolean;
  onFavoriteChange?: (voiceId: string, favorite: boolean) => void;
  previewing?: boolean;
  onPreview?: (voice: Voice) => void;
}) {
  const [isFavorite, setIsFavorite] = useState(favorite);
  const lang = languageMeta(voice.language);
  const flag = flagForVoice(voice.language, voice.accent);
  const previewable = voice.has_preview;
  const category = voice.voice_type || (showCategory ? usefulTag(voice) : "");
  const destination = href ?? `/voices/${voice.id}`;
  const languageCount = Math.max(voice.additional_language_count || 0, 0);
  const description =
    voice.description ||
    `${voice.name} is a ${category || "studio"} voice for natural narration.`;

  useEffect(() => {
    setIsFavorite(favorite);
  }, [favorite]);

  function handlePreview(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    onPreview?.(voice);
  }

  function toggleFavorite() {
    const next = !isFavorite;
    setIsFavorite(next);
    onFavoriteChange?.(voice.id, next);
    setVoiceFavorite(voice.id, next)
      .then(() =>
        trackPageEvent({
          path: typeof window !== "undefined" ? window.location.pathname : "/voices",
          event_type: "voice_favorite",
          voice_id: voice.id,
          metadata: { favorite: next },
        })
      )
      .catch((err) => {
        setIsFavorite(!next);
        onFavoriteChange?.(voice.id, !next);
        console.warn("Favorite update failed", err);
      });
  }

  return (
    <div className="group relative z-0">
      <Link
        href={destination}
        aria-label={`Open ${voice.name} details`}
        className="absolute inset-0 z-0 rounded-[14px]"
      />

      <div className="pointer-events-none absolute left-1/2 top-0 z-30 hidden w-[286px] -translate-x-1/2 -translate-y-[calc(100%+8px)] rounded-[14px] border border-[var(--color-line)] bg-[var(--color-paper)] p-3 text-left shadow-[0_18px_45px_rgba(0,0,0,0.18)] group-hover:block">
        <div className="mb-2">
          <VoiceAvatar
            name={voice.name}
            icon={voice.avatar_icon}
            palette={voice.avatar_palette}
            imageUrl={voice.avatar_image_url}
            verified={voice.verified}
            shape="square"
            className="h-9 w-9"
          />
        </div>
        <div className="truncate text-sm font-semibold text-[var(--color-ink)]">
          {voice.name}
        </div>
        <p className="mt-1 line-clamp-3 text-xs leading-5 text-[var(--color-smoke)]">
          {description}
        </p>
        <div className="mt-3 space-y-2 text-xs text-[var(--color-graphite)]">
          <div className="flex items-center gap-2">
            <IonIcon name="time-outline" size={15} />
            <span>{previewable ? "Instant preview" : "Preview pending"}</span>
          </div>
          <div className="flex items-center gap-2">
            <IonIcon name="people-outline" size={15} />
            <span>{voice.trending ? "Trending voice" : "Studio catalog"}</span>
          </div>
          <div className="flex items-center gap-2">
            <IonIcon name="language-outline" size={15} />
            <span className="flex items-center gap-1.5">
              <FlagIcon country={flag} label={`${lang.label} flag`} />
              {languageCount > 0 ? `${languageCount + 1} languages` : lang.label}
            </span>
          </div>
        </div>
      </div>

      <div className="relative z-10 flex h-[68px] items-center gap-3 rounded-[14px] px-3 transition-colors hover:bg-[var(--color-warm-taupe)]">
        <div className="relative h-[52px] w-[52px] shrink-0">
          <VoiceAvatar
            name={voice.name}
            icon={voice.avatar_icon}
            palette={voice.avatar_palette}
            imageUrl={voice.avatar_image_url}
            verified={voice.verified}
            shape="square"
            className="h-[52px] w-[52px]"
          />
          {previewable && (
            onPreview ? (
              <button
                type="button"
                onClick={handlePreview}
                aria-label={
                  previewing
                    ? `Pause ${voice.name} preview`
                    : `Play ${voice.name} preview`
                }
                className={`absolute inset-0 flex items-center justify-center text-white transition-all ${
                  previewing
                    ? "bg-black/30"
                    : "bg-black/0 opacity-0 group-hover:bg-black/30 group-hover:opacity-100"
                }`}
              >
                <span
                  className="flex items-center justify-center rounded-full bg-white/95 text-[var(--color-ink)]"
                  style={{ height: 30, width: 30 }}
                >
                  <IonIcon name={previewing ? "pause" : "play"} size={14} />
                </span>
              </button>
            ) : (
              <PlayOverlayButton
                src={previewUrl(voice.id)}
                name={voice.name}
                size={30}
                iconSize={14}
                onPlayStart={() =>
                  trackPageEvent({
                    path:
                      typeof window !== "undefined"
                        ? window.location.pathname
                        : "/voices",
                    event_type: "voice_preview",
                    voice_id: voice.id,
                  })
                }
              />
            )
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-[14px] font-semibold leading-5 text-[var(--color-ink)]">
              {voice.name}
            </span>
          </div>
          {category && (
            <div className="truncate text-[12px] leading-4 text-[var(--color-smoke)]">
              {category}
            </div>
          )}
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--color-smoke)]">
            <span className="flex min-w-0 items-center gap-1.5 truncate">
              <FlagIcon country={flag} label={`${lang.label} flag`} />
              <span className="truncate">{lang.label}</span>
            </span>
            {languageCount > 0 && (
              <span className="shrink-0 rounded-full bg-[var(--color-stone)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-smoke)]">
                +{languageCount}
              </span>
            )}
          </div>
        </div>

        <div className="relative z-20 ml-auto hidden shrink-0 items-center gap-1 text-[var(--color-ink)] group-hover:flex">
          <button
            type="button"
            aria-label={
              isFavorite
                ? `Remove ${voice.name} from favorites`
                : `Add ${voice.name} to favorites`
            }
            className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--color-warm-taupe)]"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleFavorite();
            }}
          >
            <IonIcon
              name={isFavorite ? "heart" : "heart-outline"}
              size={18}
              className={isFavorite ? "text-[var(--color-ember-orange)]" : undefined}
            />
          </button>
          <button
            type="button"
            aria-label={`Add ${voice.name}`}
            className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--color-warm-taupe)]"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <IonIcon name="add-circle-outline" size={18} />
          </button>
          {previewable && (
            <button
              type="button"
              aria-label={`Preview ${voice.name}`}
              className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--color-warm-taupe)]"
              onClick={(e) => {
                if (onPreview) {
                  handlePreview(e);
                  return;
                }
                e.preventDefault();
                e.stopPropagation();
                const player = e.currentTarget
                  .closest(".group")
                  ?.querySelector('[role="button"][aria-label*="preview"]') as
                  | HTMLElement
                  | null;
                player?.click();
              }}
            >
              <IonIcon name="reader-outline" size={17} />
            </button>
          )}
          <button
            type="button"
            aria-label={`${voice.name} options`}
            className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-[var(--color-warm-taupe)]"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <IonIcon name="ellipsis-vertical" size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}

function usefulTag(voice: Voice): string {
  const accent = (voice.accent || "").trim().toLowerCase();
  const blocked = new Set([
    accent,
    "neutral",
    "us",
    "usa",
    "american",
    "uk",
    "british",
    "english",
  ]);
  return voice.tags.find((tag) => !blocked.has(tag.trim().toLowerCase())) || "";
}
