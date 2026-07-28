import Link from "next/link";
import { VoiceCard } from "../VoiceCard";
import type { Voice } from "@/lib/api";

/**
 * MoreVoices — the bottom section of the voice detail page. Renders
 * "More voices" heading, a "View all →" link, and a 3-column grid of
 * `VoiceCard` (the existing shared card, which already owns its own
 * play/pause overlay).
 */
export function MoreVoices({ voices }: { voices: Voice[] }) {
  if (voices.length === 0) return null;
  return (
    <section className="mt-16">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="font-display text-xl text-[var(--color-ink)]">
          More voices
        </h2>
        <Link
          href="/voices"
          className="text-xs font-medium text-[var(--color-ink)] underline decoration-[var(--color-taupe)] decoration-2 underline-offset-4 hover:decoration-[var(--color-ink)]"
        >
          View all →
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {voices.map((v) => (
          <VoiceCard key={v.id} voice={v} />
        ))}
      </div>
    </section>
  );
}
