"use client";

import { IonIcon } from "../IonIcon";

export type RecentItem = {
  id: string;
  text: string;
  voice: string;
  url: string;
  backgroundUrl?: string;
  ts: number;
};

/**
 * RecentGenerations — the grid of tiles shown beneath the studio
 * composer. Each tile is a small animated orb + the truncated text
 * + the time of generation. Clicking reloads the audio in the bar.
 */
export function RecentGenerations({
  items,
  onSelect,
}: {
  items: RecentItem[];
  onSelect: (item: RecentItem) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center gap-2">
        <IonIcon
          name="time-outline"
          size={16}
          className="text-[var(--color-ink-soft)]"
        />
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-soft)]">
          Recent
        </h3>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item)}
            className="group text-left"
          >
            <div
              className="relative flex aspect-[16/9] items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_32%),linear-gradient(135deg,#3b1718,#1f1111)] transition-transform group-hover:-translate-y-0.5"
              style={
                item.backgroundUrl
                  ? {
                      backgroundImage: `linear-gradient(rgba(20,12,12,.18), rgba(20,12,12,.35)), url(${item.backgroundUrl})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }
                  : undefined
              }
            >
              <div className="absolute inset-0 bg-black/10" />
              <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-white/12 shadow-[0_10px_30px_rgba(0,0,0,0.25)] backdrop-blur-sm">
                <img
                  src="/sonara-icon.png"
                  alt=""
                  aria-hidden="true"
                  className="h-9 w-9 rounded-full object-contain drop-shadow-[0_1px_6px_rgba(255,255,255,0.28)]"
                />
              </div>
              <span className="absolute bottom-3 right-3 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[var(--color-ink)] shadow-sm">
                Text to Speech
              </span>
            </div>
            <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-[var(--color-ink)]">
              {item.text}
            </p>
            <p className="mt-1 text-xs text-[var(--color-ink-soft)]">
              {new Date(item.ts).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
