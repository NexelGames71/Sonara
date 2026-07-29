"use client";

import { IonIcon } from "../IonIcon";
import { FeaturedVoiceRow } from "../FeaturedVoiceRow";
import type { Voice } from "@/lib/api";
import type { Category } from "@/lib/voiceCategories";

/**
 * FeaturedRow — heading + count + 2-up hero row of voices. Used when
 * the active category has the `featured` flag set (currently just
 * "Trending").
 */
export function FeaturedRow({
  category,
  voices,
  previewingId,
  onPreview,
}: {
  category: Category;
  voices: Voice[];
  previewingId?: string | null;
  onPreview?: (voice: Voice) => void;
}) {
  if (voices.length === 0) return null;
  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center gap-2">
        <IonIcon
          name={category.icon}
          size={16}
          className="text-[var(--color-taupe-deep)]"
        />
        <h2 className="font-display text-xl text-[var(--color-ink)]">
          {category.label}
        </h2>
        <span className="text-xs text-[var(--color-ink-muted)]">
          · {voices.length} {voices.length === 1 ? "voice" : "voices"}
        </span>
      </div>
      <FeaturedVoiceRow
        voices={voices}
        previewingId={previewingId}
        onPreview={onPreview}
      />
    </section>
  );
}
