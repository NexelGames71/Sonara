"use client";

import { IonIcon } from "../IonIcon";
import {
  languageMeta,
  LANGUAGE_LABELS,
  SORT_OPTIONS,
  type SortMode,
} from "@/lib/voiceMeta";

export type GenderFilter = "all" | "Male" | "Female" | "Non-binary";

/**
 * LibraryFilterBar — the rounded card at the top of the /voices page
 * containing search, language/gender/sort selects, and the tag chip
 * row. The page owns all state; this component is purely
 * presentational.
 */
export function LibraryFilterBar({
  query,
  onQueryChange,
  language,
  onLanguageChange,
  languages,
  gender,
  onGenderChange,
  sort,
  onSortChange,
  tags,
  activeTags,
  onToggleTag,
  filtersActive,
  onClearAll,
}: {
  query: string;
  onQueryChange: (q: string) => void;
  language: string;
  onLanguageChange: (code: string) => void;
  languages: string[];
  gender: GenderFilter;
  onGenderChange: (g: GenderFilter) => void;
  sort: SortMode;
  onSortChange: (s: SortMode) => void;
  tags: string[];
  activeTags: Set<string>;
  onToggleTag: (t: string) => void;
  filtersActive: boolean;
  onClearAll: () => void;
}) {
  return (
    <div className="mb-6 rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-4 shadow-sm">
      <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto] md:items-center">
        {/* Search */}
        <div className="relative">
          <IonIcon
            name="search-outline"
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-soft)]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search by name, accent, or tag…"
            aria-label="Search voices"
            className="h-9 w-full rounded-full border border-[var(--color-line)] bg-white pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-soft)]/70 transition-colors focus:border-[var(--color-clay)] focus:outline-none focus:ring-2 focus:ring-[var(--color-clay)]/20"
          />
        </div>

        {/* Language */}
        <div className="relative">
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value)}
            aria-label="Filter by language"
            className="h-9 w-full appearance-none rounded-full border border-[var(--color-line)] bg-white pl-3 pr-8 text-sm text-[var(--color-ink)] transition-colors focus:border-[var(--color-clay)] focus:outline-none focus:ring-2 focus:ring-[var(--color-clay)]/20 md:w-40"
          >
            <option value="all">All languages</option>
            {languages.map((code) => (
              <option key={code} value={code}>
                {languageMeta(code).label}
              </option>
            ))}
            {!languages.includes("en") && (
              <option value="en">
                {LANGUAGE_LABELS.en.label}
              </option>
            )}
          </select>
          <IonIcon
            name="chevron-down-outline"
            size={14}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-soft)]"
          />
        </div>

        {/* Gender */}
        <div className="relative">
          <select
            value={gender}
            onChange={(e) => onGenderChange(e.target.value as GenderFilter)}
            aria-label="Filter by gender"
            className="h-9 w-full appearance-none rounded-full border border-[var(--color-line)] bg-white pl-3 pr-8 text-sm text-[var(--color-ink)] transition-colors focus:border-[var(--color-clay)] focus:outline-none focus:ring-2 focus:ring-[var(--color-clay)]/20 md:w-36"
          >
            <option value="all">All genders</option>
            <option value="Female">Female</option>
            <option value="Male">Male</option>
            <option value="Non-binary">Non-binary</option>
          </select>
          <IonIcon
            name="chevron-down-outline"
            size={14}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-soft)]"
          />
        </div>

        {/* Sort */}
        <div className="relative">
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortMode)}
            aria-label="Sort voices"
            className="h-9 w-full appearance-none rounded-full border border-[var(--color-line)] bg-white pl-3 pr-8 text-sm text-[var(--color-ink)] transition-colors focus:border-[var(--color-clay)] focus:outline-none focus:ring-2 focus:ring-[var(--color-clay)]/20 md:w-32"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>
                Sort: {o.label}
              </option>
            ))}
          </select>
          <IonIcon
            name="chevron-down-outline"
            size={14}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-ink-soft)]"
          />
        </div>
      </div>

      {/* Tag chips */}
      {tags.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
            Tags
          </span>
          {tags.map((t) => {
            const active = activeTags.has(t);
            return (
              <button
                key={t}
                type="button"
                onClick={() => onToggleTag(t)}
                aria-pressed={active}
                className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-[var(--color-clay)] bg-[var(--color-clay)] text-white"
                    : "border-[var(--color-line)] bg-white text-[var(--color-ink-soft)] hover:border-[var(--color-taupe)] hover:text-[var(--color-ink)]"
                }`}
              >
                {t}
              </button>
            );
          })}
          {filtersActive && (
            <button
              type="button"
              onClick={onClearAll}
              className="ml-1 rounded-full px-2 py-1 text-[11px] font-medium text-[var(--color-taupe-deep)] underline-offset-2 hover:underline"
            >
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
}
