"use client";

import { useEffect, useId, useRef, useState } from "react";
import { IonIcon } from "../IonIcon";

const PREVIEW_PLAY_EVENT = "sonara-preview-play";

/**
 * PlayOverlayButton — small circular play/pause overlay used inside voice
 * cards and featured rows. Owns its own audio element + play/pause state.
 *
 * The parent renders this on top of an avatar; clicking toggles playback.
 * Stops propagation so the click doesn't bubble to a wrapping link.
 */
export function PlayOverlayButton({
  src,
  name,
  showWhenIdle = false,
  size = 28,
  iconSize = 14,
  className = "",
  onPlayStart,
}: {
  /** Audio source URL (preview or generated blob). */
  src: string;
  /** Used in the aria-label. */
  name: string;
  /** Show the overlay button at all times; otherwise only on hover/play. */
  showWhenIdle?: boolean;
  /** Diameter of the white circular button. */
  size?: number;
  /** Size of the play/pause ionicon. */
  iconSize?: number;
  className?: string;
  onPlayStart?: () => void;
}) {
  const playerId = useId();
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) a.play().catch(() => setPlaying(false));
    else a.pause();
  }, [playing]);

  // Pause + reset on unmount so a card that scrolls out doesn't keep
  // playing in the background.
  useEffect(() => {
    function pauseWhenAnotherPreviewStarts(event: Event) {
      const detail = (event as CustomEvent<{ id?: string }>).detail;
      if (detail?.id !== playerId) setPlaying(false);
    }

    window.addEventListener(PREVIEW_PLAY_EVENT, pauseWhenAnotherPreviewStarts);
    return () => {
      window.removeEventListener(
        PREVIEW_PLAY_EVENT,
        pauseWhenAnotherPreviewStarts
      );
      audioRef.current?.pause();
    };
  }, [playerId]);

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setPlaying((p) => {
      if (!p) {
        onPlayStart?.();
        window.dispatchEvent(
          new CustomEvent(PREVIEW_PLAY_EVENT, { detail: { id: playerId } })
        );
      }
      return !p;
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={
          playing ? `Pause ${name} preview` : `Play ${name} preview`
        }
        className={`absolute inset-0 flex items-center justify-center bg-black/0 text-white transition-all ${
          playing
            ? "bg-black/30"
            : showWhenIdle
            ? ""
            : "opacity-0 group-hover:bg-black/30 group-hover:opacity-100"
        } ${className}`}
      >
        <span
          className="flex items-center justify-center rounded-full bg-white/95 text-[var(--color-ink)]"
          style={{ height: size, width: size }}
        >
          <IonIcon name={playing ? "pause" : "play"} size={iconSize} />
        </span>
      </button>
      <audio
        ref={audioRef}
        src={src}
        onEnded={() => setPlaying(false)}
        preload="none"
      />
    </>
  );
}
