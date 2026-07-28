"use client";

import { useEffect, useRef, useState } from "react";
import { FlagIcon } from "../FlagIcon";
import { IonIcon } from "../IonIcon";

/**
 * LanguagePicker — small inline button + dropdown used in the studio
 * bottom audio bar. Self-contained: owns its own open/close state and
 * outside-click handling. The bar just wires `value` / `onChange` /
 * `options` to it.
 */
export function LanguagePicker({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (code: string) => void;
  options: { code: string; label: string; country: string; voice: string }[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const current = options.find((o) => o.code === value);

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
        className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium text-[var(--color-ink-soft)] transition-colors hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)]"
        aria-label="Select preview language"
        aria-expanded={open}
      >
        <IonIcon
          name="globe-outline"
          size={12}
          className="text-[var(--color-clay)]"
        />
        {current ? (
          <span className="inline-flex items-center gap-1.5">
            <FlagIcon country={current.country} label={`${current.label} flag`} />
            {current.label}
          </span>
        ) : (
          <span>—</span>
        )}
        <IonIcon
          name="chevron-down-outline"
          size={12}
          className="opacity-60"
        />
      </button>
      {open && (
        <div className="absolute left-0 z-20 mt-2 w-48 overflow-auto rounded-xl border border-[var(--color-line)] bg-white py-1 shadow-lg max-h-60 bottom-full mb-2">
          {options.map((o) => {
            const active = o.code === value;
            return (
              <button
                key={o.code}
                type="button"
                onClick={() => {
                  onChange(o.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--color-cream)] ${
                  active ? "bg-[var(--color-cream)]" : ""
                }`}
              >
                <FlagIcon country={o.country} label={`${o.label} flag`} />
                <span className="flex-1 text-sm font-medium text-[var(--color-ink)]">
                  {o.label}
                </span>
                <span className="text-[11px] text-[var(--color-ink-muted)]">
                  {o.voice}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
