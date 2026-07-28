"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Equalizer } from "../Equalizer";
import { VoiceAvatar } from "../VoiceAvatar";
import { fetchVoices, type Voice } from "@/lib/api";

/**
 * VoicesCatalog — marketing section fed by the live API catalog.
 */
export function VoicesCatalog() {
  const [voices, setVoices] = useState<Voice[]>([]);

  useEffect(() => {
    fetchVoices()
      .then((v) => setVoices(v.slice(0, 6)))
      .catch(() => setVoices([]));
  }, []);

  return (
    <section
      id="voices"
      className="border-y border-[var(--color-stone)] bg-[var(--color-warm-taupe)]"
    >
      <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--color-smoke)]">
              The catalog
            </p>
            <h2 className="font-display mt-4 text-[clamp(2rem,4vw,3.25rem)] leading-tight text-[var(--color-ink)]">
              Studio voices. Endless stories.
            </h2>
          </div>
          <Link
            href="/voices"
            className="text-sm font-medium text-[var(--color-ink)] underline decoration-[var(--color-stone)] decoration-2 underline-offset-4 hover:decoration-[var(--color-ink)]"
          >
            Browse the library →
          </Link>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {voices.map((v) => (
            <Link
              key={v.id}
              href={`/voices/${v.id}`}
              className="group rounded-[20px] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-7 transition-shadow hover:shadow-[var(--shadow-lift)]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <VoiceAvatar
                    name={v.name}
                    icon={v.avatar_icon}
                    palette={v.avatar_palette}
                    imageUrl={v.avatar_image_url}
                    verified={v.verified}
                    size="md"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <div className="font-display text-lg text-[var(--color-ink)]">
                        {v.name}
                      </div>
                    </div>
                    <div className="text-xs text-[var(--color-ash)]">
                      {v.gender} · {v.accent}
                    </div>
                  </div>
                </div>
                <Equalizer bars={4} />
              </div>
              <p className="mt-5 text-sm leading-relaxed text-[var(--color-smoke)]">
                {v.description}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {v.tags.slice(0, 3).map((t) => (
                  <span
                    key={t}
                    className="rounded-full border border-[var(--color-stone)] bg-[var(--color-warm-taupe)] px-3 py-1 text-xs text-[var(--color-smoke)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
