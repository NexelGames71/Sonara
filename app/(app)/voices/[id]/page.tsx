"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FlagIcon } from "@/components/FlagIcon";
import { IonIcon } from "@/components/IonIcon";
import { fetchVoices, type Voice } from "@/lib/api";
import { flagForVoice, languageMeta } from "@/lib/voiceMeta";
import { BackLink } from "@/components/voice-detail/BackLink";
import { VoiceOrb } from "@/components/voice-detail/VoiceOrb";
import { VoiceMetadata } from "@/components/voice-detail/VoiceMetadata";
import { MoreVoices } from "@/components/voice-detail/MoreVoices";
import { InlinePreviewPlayer } from "@/components/audio/InlinePreviewPlayer";

/**
 * Voice detail page. Mirrors ElevenLabs's voice-detail panel:
 *   - large orb + name + metadata on the left
 *   - full description, full tag list, "Use in Studio" CTA on the right
 *   - inline audio preview player
 *   - "More voices" row at the bottom
 *
 * Receives `params` as a Promise (Next 15 dynamic API).
 */
export default function VoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchVoices()
      .then((v) => {
        if (!active) return;
        setVoices(v);
        setError(null);
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "Could not load voice");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const voice = useMemo(() => voices.find((v) => v.id === id), [voices, id]);
  const related = useMemo(() => {
    if (!voice) return [];
    return voices.filter((v) => v.id !== voice.id).slice(0, 3);
  }, [voices, voice]);

  if (loading) return <DetailSkeleton />;

  if (error) {
    return (
      <div className="mx-auto max-w-3xl">
        <div className="rounded-2xl border border-[var(--color-rust)]/30 bg-[var(--color-rust)]/5 px-5 py-4 text-sm text-[var(--color-rust)]">
          {error}
        </div>
        <div className="mt-4">
          <BackLink />
        </div>
      </div>
    );
  }

  if (!voice) notFound();

  const lang = languageMeta(voice.language);
  const flag = flagForVoice(voice.language, voice.accent);

  return (
    <div className="mx-auto max-w-6xl">
      <BackLink />

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        {/* ------------------------------------------------ Left: orb + preview */}
        <div>
          <VoiceOrb
            name={voice.name}
            icon={voice.avatar_icon}
            palette={voice.avatar_palette}
            imageUrl={voice.avatar_image_url}
            verified={voice.verified}
          />

          <div className="mt-5">
            <InlinePreviewPlayer
              src={`/api/voices/${voice.id}/preview`}
              disabled={!voice.has_preview}
            />
            {!voice.has_preview && (
              <p className="mt-2 text-[11px] text-[var(--color-ink-muted)]">
                No preview sample is available for this voice yet.
              </p>
            )}
          </div>
        </div>

        {/* ----------------------------------------- Right: identity + actions */}
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--color-taupe-deep)]">
            Voice
          </p>
          <div className="mt-2 flex items-center gap-2">
            <h1 className="font-display text-[clamp(2.25rem,5vw,3.25rem)] leading-tight text-[var(--color-ink)]">
              {voice.name}
            </h1>
            {voice.voice_type && (
              <span className="rounded-full border border-[var(--color-line)] bg-[var(--color-cream)] px-3 py-1 text-xs font-medium text-[var(--color-ink-soft)]">
                {voice.voice_type}
              </span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[var(--color-ink-soft)]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[var(--color-cream)] px-3 py-1 text-[11px] font-medium text-[var(--color-ink-soft)]">
              <FlagIcon country={flag} label={`${lang.label} flag`} />
              {lang.label}
            </span>
            <span className="rounded-full border border-[var(--color-line)] bg-[var(--color-cream)] px-3 py-1 text-[11px] font-medium text-[var(--color-ink-soft)]">
              {voice.gender}
            </span>
            {voice.accent ? (
              <span className="rounded-full border border-[var(--color-line)] bg-[var(--color-cream)] px-3 py-1 text-[11px] font-medium text-[var(--color-ink-soft)]">
                {voice.accent} accent
              </span>
            ) : null}
          </div>

          <p className="mt-6 text-base leading-relaxed text-[var(--color-ink-soft)]">
            {voice.description}
          </p>

          {voice.tags.length > 0 && (
            <div className="mt-6">
              <h2 className="text-[10px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
                Use cases
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {voice.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-[var(--color-line)] bg-white px-3 py-1 text-[11px] font-medium text-[var(--color-ink-soft)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={`/studio?voice=${encodeURIComponent(voice.id)}`}
              className="inline-flex items-center gap-2 rounded-full bg-[var(--color-clay)] px-6 py-3 text-sm font-medium text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <IonIcon name="mic" size={16} />
              Use in Studio
            </Link>
            <Link
              href="/voices"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--color-line)] bg-white px-5 py-3 text-sm font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-taupe)]"
            >
              <IonIcon name="grid-outline" size={16} />
              Back to library
            </Link>
          </div>

          <VoiceMetadata
            rows={[
              { label: "ID", value: voice.id, mono: true },
              { label: "Language", value: lang.label },
              { label: "Voice type", value: voice.voice_type || "â€”" },
              { label: "Gender", value: voice.gender },
              { label: "Accent", value: voice.accent || "—" },
              { label: "Tags", value: voice.tags.join(", ") || "—" },
              { label: "Preview", value: voice.has_preview ? "Available" : "None" },
            ]}
          />
        </div>
      </div>

      <MoreVoices voices={related} />
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-6xl">
      <div className="h-4 w-24 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div className="aspect-square w-full animate-pulse rounded-3xl bg-[var(--color-cream-deep)]" />
        <div>
          <div className="h-3 w-16 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
          <div className="mt-3 h-10 w-2/3 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
          <div className="mt-4 h-4 w-1/3 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
          <div className="mt-8 space-y-2">
            <div className="h-3 w-full animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
            <div className="h-3 w-5/6 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
            <div className="h-3 w-2/3 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
