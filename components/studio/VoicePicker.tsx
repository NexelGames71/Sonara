"use client";

import { useEffect, useRef, useState } from "react";
import { FlagIcon } from "../FlagIcon";
import { IonIcon } from "../IonIcon";
import { VoiceAvatar } from "../VoiceAvatar";
import { flagForVoice, languageMeta } from "@/lib/voiceMeta";
import type { Voice } from "@/lib/api";

/**
 * VoicePicker — the inline voice selector in the studio's speech
 * controls. Renders the same voice-chip avatar + name as before, but
 * clicking opens a dropdown of every available voice. Self-contained:
 * owns its own open/close state and outside-click handling. The page
 * passes `voices`, `value`, and `onChange`.
 */
export function VoicePicker({
  voices,
  value,
  onChange,
}: {
  voices: Voice[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const current = voices.find((v) => v.id === value);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Select voice"
        className="flex items-center gap-2 rounded-full px-1.5 py-1 transition-colors hover:bg-[var(--color-cream)]"
      >
        <VoiceAvatar
          name={current?.name || "Select voice"}
          icon={current?.avatar_icon}
          palette={current?.avatar_palette}
          imageUrl={current?.avatar_image_url}
          verified={current?.verified}
          size="sm"
        />
        <span className="text-sm font-medium text-[var(--color-ink)]">
          {current?.name || "Select voice"}
        </span>
        {current?.voice_type && (
          <span className="hidden rounded-full bg-[var(--color-cream)] px-1.5 py-0.5 text-[10px] text-[var(--color-ink-soft)] sm:inline">
            {current.voice_type}
          </span>
        )}
        <IonIcon
          name="chevron-down-outline"
          size={14}
          className="text-[var(--color-ink-soft)]"
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 z-30 mt-2 max-h-72 w-64 overflow-auto rounded-xl border border-[var(--color-line)] bg-white py-1 shadow-lg"
        >
          {voices.length === 0 ? (
            <div className="px-3 py-2 text-xs text-[var(--color-ink-muted)]">
              No voices available.
            </div>
          ) : (
            voices.map((v) => {
              const lang = languageMeta(v.language);
              const flag = flagForVoice(v.language, v.accent);
              const active = v.id === value;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(v.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--color-cream)] ${
                    active ? "bg-[var(--color-cream)]" : ""
                  }`}
                >
                  <VoiceAvatar
                    name={v.name}
                    icon={v.avatar_icon}
                    palette={v.avatar_palette}
                    imageUrl={v.avatar_image_url}
                    verified={v.verified}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate font-medium text-[var(--color-ink)]">
                        {v.name}
                      </span>
                      {v.voice_type && (
                        <span className="shrink-0 rounded-full bg-[var(--color-cream)] px-1.5 py-0.5 text-[10px] text-[var(--color-ink-soft)]">
                          {v.voice_type}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 truncate text-[11px] text-[var(--color-ink-muted)]">
                      <FlagIcon country={flag} label={`${lang.label} flag`} />
                      <span className="truncate">
                        {lang.label} · {v.gender}
                      </span>
                    </div>
                  </div>
                  {active && (
                    <IonIcon
                      name="checkmark"
                      size={14}
                      className="text-[var(--color-clay)]"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
