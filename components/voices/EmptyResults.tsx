"use client";

import { IonIcon } from "../IonIcon";

/**
 * EmptyResults — the centered "No voices match those filters" card
 * with a clear-filters button. Used by /voices when filters leave
 * nothing in the catalog.
 */
export function EmptyResults({ onClear }: { onClear: () => void }) {
  return (
    <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-cream-deep)] text-[var(--color-ink-soft)]">
        <IonIcon name="search-outline" size={26} />
      </div>
      <h3 className="font-display text-lg text-[var(--color-ink)]">
        No voices match those filters
      </h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--color-ink-soft)]">
        Try removing a tag, switching language, or clearing the search.
      </p>
      <button
        type="button"
        onClick={onClear}
        className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-white px-4 py-2 text-xs font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-taupe)]"
      >
        <IonIcon name="refresh-outline" size={14} />
        Clear filters
      </button>
    </div>
  );
}
