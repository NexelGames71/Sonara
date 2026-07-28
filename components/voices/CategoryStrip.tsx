"use client";

import { IonIcon } from "../IonIcon";
import type { Category } from "@/lib/voiceCategories";

/**
 * CategoryStrip — horizontal pill row used at the top of the /voices
 * page. Renders each category as a rounded button; the active one
 * uses the inverted dark style. The strip is horizontally scrollable
 * on narrow viewports and hides its scrollbar.
 */
export function CategoryStrip({
  categories,
  activeId,
  onSelect,
}: {
  categories: Category[];
  activeId: string;
  onSelect: (id: Category["id"]) => void;
}) {
  if (categories.length <= 1) return null;
  return (
    <div className="mb-5 -mx-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex items-center gap-2 px-1">
        {categories.map((c) => {
          const active = c.id === activeId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onSelect(c.id)}
              aria-pressed={active}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]"
                  : "border-[var(--color-line)] bg-[var(--color-paper)] text-[var(--color-ink-soft)] hover:border-[var(--color-taupe)] hover:text-[var(--color-ink)]"
              }`}
            >
              <IonIcon name={c.icon} size={14} />
              <span>{c.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
