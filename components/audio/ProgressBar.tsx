"use client";

/**
 * ProgressBar — seekable audio progress bar.
 *
 * Used by both AudioPlayerBar (studio bottom) and InlinePreviewPlayer
 * (voice detail). Pure presentational: the parent owns the audio
 * element and passes in the current/duration timestamps + a
 * fraction-based seek callback.
 */
export function ProgressBar({
  currentTime,
  duration,
  onSeek,
  accentClass = "bg-[var(--color-clay)]",
  ringClass = "ring-[var(--color-clay)]",
}: {
  currentTime: number;
  duration: number;
  onSeek: (fraction: number) => void;
  /** Tailwind class for the filled portion. Defaults to clay. */
  accentClass?: string;
  /** Tailwind class for the hover thumb's ring. Defaults to clay. */
  ringClass?: string;
}) {
  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = (e.clientX - rect.left) / rect.width;
    onSeek(frac);
  }

  const pct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      onClick={handleClick}
      className="group relative h-1 flex-1 cursor-pointer rounded-full bg-slate-200"
    >
      <div
        className={`absolute left-0 top-0 h-full rounded-full transition-[width] duration-150 ${accentClass}`}
        style={{ width: `${pct}%` }}
      />
      <div
        className={`absolute top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-white shadow opacity-0 transition-opacity group-hover:opacity-100 ${ringClass}`}
        style={{ left: `calc(${pct}% - 6px)` }}
      />
    </div>
  );
}

export function fmtTime(s: number): string {
  if (!s || !isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}
