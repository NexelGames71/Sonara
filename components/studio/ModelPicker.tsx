"use client";

import { useEffect, useRef, useState } from "react";
import { IonIcon } from "../IonIcon";

/**
 * ModelPicker — rounded pill button with a dropdown listing model
 * options. Currently only "Sonara 0.5" is selectable, but the API is
 * shaped to accept more later.
 */
export function ModelPicker({
  value,
  onChange,
  options = [
    {
      id: "sonara-0.5",
      label: "Sonara 0.5",
      description: "Default Sonara voice model.",
    },
  ],
}: {
  value: string;
  onChange: (v: string) => void;
  options?: { id: string; label: string; description?: string }[];
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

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

  const current = options.find((o) => o.id === value) ?? options[0];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-white px-3 py-1 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-taupe)] hover:bg-[var(--color-cream)]"
        aria-label="Select voice model"
        aria-expanded={open}
      >
        <IonIcon
          name="sparkles-outline"
          size={14}
          className="text-[var(--color-clay)]"
        />
        <span>{current.label}</span>
        <IonIcon
          name="chevron-down-outline"
          size={14}
          className="text-[var(--color-ink-soft)]"
        />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-[var(--color-line)] bg-white shadow-lg">
          {options.map((o) => {
            const active = o.id === value;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
                className={`flex w-full items-start gap-2 px-3 py-2.5 text-left text-xs transition-colors hover:bg-[var(--color-cream)] ${
                  active ? "bg-[var(--color-cream)]" : ""
                }`}
              >
                <IonIcon
                  name={active ? "checkmark-circle" : "ellipse-outline"}
                  size={16}
                  className={
                    active
                      ? "mt-0.5 text-[var(--color-clay)]"
                      : "mt-0.5 text-[var(--color-ink-soft)]"
                  }
                />
                <div className="flex-1">
                  <div className="font-medium text-[var(--color-ink)]">
                    {o.label}
                  </div>
                  {o.description && (
                    <div className="mt-0.5 text-[10px] text-[var(--color-ink-muted)]">
                      {o.description}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
