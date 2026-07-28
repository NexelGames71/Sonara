"use client";

import { cn } from "@/lib/cn";

/**
 * Switch — an accessible on/off toggle. The knob slides between ends (not just
 * a color change): `inline-flex items-center` centers it and `translate-x`
 * moves it, so the position visibly reflects state.
 */
export function Switch({
  checked,
  onChange,
  disabled = false,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ink)]/20 disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-[var(--color-ink)]" : "bg-[var(--color-ash)]/50"
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200",
          checked ? "translate-x-[18px]" : "translate-x-0.5"
        )}
      />
    </button>
  );
}
