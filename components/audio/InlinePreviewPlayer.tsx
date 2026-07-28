"use client";

import { useRef, useState } from "react";
import { IonIcon } from "../IonIcon";
import { ProgressBar, fmtTime } from "./ProgressBar";

/**
 * InlinePreviewPlayer — small rounded card with play/pause, timeline, and
 * download, used on the voice detail page. Self-contained: it owns its
 * own audio element and play/pause state. Stops on unmount.
 */
export function InlinePreviewPlayer({
  src,
  disabled = false,
  title = "Preview sample",
  subtitle = "Reference voice · MP3",
}: {
  src: string;
  disabled?: boolean;
  title?: string;
  subtitle?: string;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  function toggle() {
    const a = audioRef.current;
    if (!a) return;
    if (playing) a.pause();
    else a.play().catch(() => setPlaying(false));
  }

  function seek(fraction: number) {
    const a = audioRef.current;
    if (!a || !a.duration) return;
    a.currentTime = Math.max(0, Math.min(1, fraction)) * a.duration;
  }

  return (
    <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          disabled={disabled}
          aria-label={playing ? "Pause preview" : "Play preview"}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-clay)] text-white transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <IonIcon name={playing ? "pause" : "play"} size={18} />
        </button>
        <div className="flex-1">
          <div className="text-xs font-medium text-[var(--color-ink)]">
            {title}
          </div>
          <div className="text-[11px] text-[var(--color-ink-muted)]">
            {subtitle}
          </div>
        </div>
        <a
          href={src}
          download
          aria-label="Download preview"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--color-ink-soft)] transition-colors hover:bg-[var(--color-cream-deep)] hover:text-[var(--color-ink)]"
        >
          <IonIcon name="download-outline" size={16} />
        </a>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="w-9 shrink-0 text-right text-[10px] tabular-nums text-[var(--color-ink-muted)]">
          {fmtTime(currentTime)}
        </span>
        <ProgressBar
          currentTime={currentTime}
          duration={duration}
          onSeek={seek}
        />
        <span className="w-9 shrink-0 text-[10px] tabular-nums text-[var(--color-ink-muted)]">
          {fmtTime(duration)}
        </span>
      </div>
      <audio
        ref={audioRef}
        src={src}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) =>
          setDuration(isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)
        }
        preload="metadata"
      />
    </div>
  );
}
