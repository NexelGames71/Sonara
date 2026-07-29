import { VoiceCard } from "../VoiceCard";
import type { Voice } from "@/lib/api";
import { IonIcon } from "../IonIcon";

/**
 * VoiceGrid — 3-column responsive grid of `VoiceCard`s. Renders the
 * optional "All {category} voices" heading when a non-default category
 * is active, plus a result-count chip.
 */
export function VoiceGrid({
  voices,
  categoryLabel,
  isFeaturedCategory,
  favoriteIds,
  onFavoriteChange,
  previewingId,
  onPreview,
}: {
  voices: Voice[];
  categoryLabel: string;
  isFeaturedCategory: boolean;
  favoriteIds?: Set<string>;
  onFavoriteChange?: (voiceId: string, favorite: boolean) => void;
  previewingId?: string | null;
  onPreview?: (voice: Voice) => void;
}) {
  if (voices.length === 0) return null;
  return (
    <section>
      {isFeaturedCategory && (
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <IonIcon
              name="grid-outline"
              size={14}
              className="text-[var(--color-ink-soft)]"
            />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-ink-soft)]">
              All {categoryLabel.toLowerCase()} voices
            </h2>
          </div>
          <span className="text-[11px] text-[var(--color-ink-muted)]">
            {voices.length} {voices.length === 1 ? "result" : "results"}
          </span>
        </div>
      )}
      <div className="grid gap-x-6 gap-y-2 md:grid-cols-2 xl:grid-cols-3">
        {voices.map((v) => (
          <VoiceCard
            key={v.id}
            voice={v}
            favorite={favoriteIds?.has(v.id) ?? false}
            onFavoriteChange={onFavoriteChange}
            previewing={previewingId === v.id}
            onPreview={onPreview}
          />
        ))}
      </div>
    </section>
  );
}
