"use client";

import { RefObject } from "react";
import { IonIcon } from "../IonIcon";
import { ProgressBar, fmtTime } from "./ProgressBar";
import { LanguagePicker } from "../studio/LanguagePicker";

/**
 * AudioPlayerBar — the studio's fixed-bottom audio bar. Renders the same
 * three-zone layout as before: voice identity on the left, play/timeline
 * in the center, download on the right. The animated orb + language
 * picker sit beside the voice name.
 *
 * The bar is purely presentational. The studio page owns the audio
 * element (attached via the `audioRef` it passes in) and all related
 * state. The bar wires the audio's events back to the page via the
 * `onPlay` / `onPause` / `onEnded` / `onTimeUpdate` / `onLoadedMetadata`
 * callbacks. The page feeds the resulting `currentTime` / `duration` /
 * `playing` values back into the bar as props.
 */
export function AudioPlayerBar({
  audioRef,
  audioUrl,
  playing,
  currentTime,
  duration,
  text,
  voiceName,
  downloadName,
  // Language picker wiring — the page owns the list and state.
  language,
  onLanguageChange,
  languageOptions,
  onSeek,
  // Audio event bridges — page sets its own state from these.
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  onLoadedMetadata,
  // Optional: when set, the Download button routes through this
  // callback instead of being a plain <a>. Used to gate the download
  // behind a login check.
  requireAuth,
}: {
  audioRef: RefObject<HTMLAudioElement | null>;
  audioUrl: string;
  playing: boolean;
  currentTime: number;
  duration: number;
  /** The generated text — first line becomes the bar's title. */
  text: string;
  /** Selected voice's display name. Falls back to "Sonara". */
  voiceName: string;
  /** Filename for the download link. */
  downloadName: string;
  // Language picker
  language: string;
  onLanguageChange: (code: string) => void;
  languageOptions: { code: string; label: string; country: string; voice: string }[];
  onSeek: (fraction: number) => void;
  // Audio event bridges
  onPlay: () => void;
  onPause: () => void;
  onEnded: () => void;
  onTimeUpdate: (t: number) => void;
  onLoadedMetadata: (d: number) => void;
  /** When provided, Download becomes a button that calls this. */
  requireAuth?: () => void;
}) {
  function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (playing) a.pause();
    else a.play().catch(() => {});
  }

  const firstLine = text.split("\n")[0].trim() || text.trim() || "Untitled";

  return (
    <div
      className="fixed bottom-0 right-0 z-50 border-t border-[var(--color-line)] bg-[var(--color-paper)]/95 backdrop-blur transition-all duration-300"
      style={{ left: "var(--sidebar-w)" }}
    >
      <div className="flex w-full items-center gap-4 px-4 py-3 sm:px-6">
        {/* -------- Voice identity (left) -------- */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full">
            <video
              loop
              muted
              playsInline
              preload="auto"
              className="h-full w-full rounded-full object-cover"
            >
              <source src="/videos/sonara-icon-animated.webm" type="video/webm" />
              <source src="/sonara-icon-animated.mp4" type="video/mp4" />
            </video>
          </div>
          <div className="flex flex-col">
            <span className="max-w-[18rem] truncate text-sm font-medium text-[var(--color-ink)]">
              {firstLine}
            </span>
            <div className="flex items-center gap-2">
              <span className="truncate text-sm text-[var(--color-ink-soft)]">
                {voiceName || "Sonara"}
              </span>
              <LanguagePicker
                value={language}
                onChange={onLanguageChange}
                options={languageOptions}
              />
            </div>
          </div>
        </div>

        {/* -------- Timeline + play (center) -------- */}
        <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col items-center">
          <audio
            ref={audioRef}
            src={audioUrl}
            onPlay={onPlay}
            onPause={onPause}
            onEnded={onEnded}
            onTimeUpdate={(e) => onTimeUpdate(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) =>
              onLoadedMetadata(
                isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0
              )
            }
            className="hidden"
          />
          <div className="relative flex w-full items-center gap-2 pt-8">
            <span className="w-9 shrink-0 text-right text-[10px] tabular-nums text-[var(--color-ink-muted)]">
              {fmtTime(currentTime)}
            </span>
            <ProgressBar
              currentTime={currentTime}
              duration={duration}
              onSeek={onSeek}
            />
            <span className="w-9 shrink-0 text-[10px] tabular-nums text-[var(--color-ink-muted)]">
              {fmtTime(duration)}
            </span>
            {/* Play/pause button — the original PNG orb, sitting above
                the progress bar, centered. */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggle();
              }}
              className="absolute left-1/2 top-0 z-10 flex h-9 w-9 -translate-x-1/2 items-center justify-center border-0 bg-transparent p-0 transition-transform hover:scale-105"
              style={{ transform: "translate(-50%, -10%)" }}
              aria-label={playing ? "Pause" : "Play"}
            >
              <img
                src={playing ? "/images/pause.png" : "/images/play.png"}
                alt={playing ? "Pause" : "Play"}
                className="h-full w-full object-contain"
              />
            </button>
          </div>
        </div>

        {/* -------- Download (right) -------- */}
        {requireAuth ? (
          <button
            type="button"
            onClick={requireAuth}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-taupe)]"
          >
            <IonIcon name="download-outline" size={16} />
            <span className="hidden sm:inline">Download</span>
          </button>
        ) : (
          <a
            href={audioUrl}
            download={downloadName}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] px-3 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-taupe)]"
          >
            <IonIcon name="download-outline" size={16} />
            <span className="hidden sm:inline">Download</span>
          </a>
        )}
      </div>
    </div>
  );
}
