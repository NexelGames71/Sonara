import Link from "next/link";
import { Equalizer } from "../Equalizer";

/**
 * MarketingHero — the "The most beautiful way to speak" hero on the
 * marketing home. Self-contained: the voice marquee strip below the
 * hero lives here too (it sits inside the same outer section as the
 * hero in the original).
 */
export function MarketingHero() {
  const VOICE_STRIP = [
    "Nexa", "Clara", "Brad", "Corey", "Reid", "Tyler",
    "Nexa", "Clara", "Brad", "Corey", "Reid", "Tyler",
  ];

  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto max-w-6xl px-6 pt-20 pb-24 md:pt-28 md:pb-32">
        <div className="grid items-center gap-12 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] px-3.5 py-1.5 text-xs text-[var(--color-ink-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-sage)]" />
              Now in public beta
            </div>
            <h1 className="font-display mt-6 text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.98] text-[var(--color-ink)]">
              The most beautiful
              <br />
              way to <em className="italic text-[var(--color-taupe-deep)]">speak</em>.
            </h1>
            <p className="mt-7 max-w-md text-lg leading-relaxed text-[var(--color-ink-soft)]">
              Sonara turns text into natural, expressive speech. Studio-grade
              voices for narration, assistants, and storytelling — generated
              in seconds.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/studio"
                className="rounded-full bg-[var(--color-clay)] px-7 py-3.5 text-sm font-medium text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Open the Studio →
              </Link>
              <a
                href="#voices"
                className="rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] px-7 py-3.5 text-sm font-medium text-[var(--color-ink)] transition-colors hover:border-[var(--color-taupe)]"
              >
                Hear the voices
              </a>
            </div>
            <p className="mt-6 text-xs text-[var(--color-ink-muted)]">
              No credit card · Free tier · 6 voices included
            </p>
          </div>

          {/* Animated Sonara icon hero visual */}
          <div className="relative flex items-center justify-center">
            <div
              className="relative flex items-center justify-center overflow-hidden rounded-full"
              style={{ width: 360, height: 360 }}
            >
              <div className="absolute inset-0 overflow-hidden rounded-full">
                <div
                  className="fluid-blob-1 absolute -inset-[15%] blur-2xl"
                  style={{
                    background:
                      "radial-gradient(circle at 45% 45%, rgba(255,255,255,0.50) 0%, rgba(168,216,255,0.38) 30%, transparent 65%)",
                  }}
                />
                <div
                  className="fluid-blob-2 absolute -inset-[15%] blur-2xl"
                  style={{
                    background:
                      "radial-gradient(circle at 55% 50%, rgba(168,216,255,0.42) 0%, rgba(74,144,226,0.28) 35%, transparent 68%)",
                    mixBlendMode: "screen",
                  }}
                />
                <div
                  className="fluid-blob-3 absolute -inset-[15%] blur-xl"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 55%, rgba(255,255,255,0.30) 0%, rgba(200,230,255,0.22) 40%, transparent 60%)",
                    mixBlendMode: "screen",
                  }}
                />
                <div
                  className="fluid-shimmer absolute inset-0 blur-md"
                  style={{
                    background:
                      "conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(255,255,255,0.14) 40deg, transparent 80deg, rgba(168,216,255,0.10) 160deg, transparent 200deg, rgba(255,255,255,0.12) 280deg, transparent 320deg)",
                    mixBlendMode: "screen",
                  }}
                />
              </div>
              <video
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                className="relative h-full w-full rounded-full object-cover"
              >
                <source src="/videos/sonara-icon-animated.webm" type="video/webm" />
                <source src="/sonara-icon-animated.mp4" type="video/mp4" />
                <img
                  src="/sonara-icon.png"
                  alt="Sonara"
                  className="h-full w-full rounded-full object-cover"
                />
              </video>
            </div>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-[var(--color-line)] bg-[var(--color-paper)]/80 px-4 py-2 backdrop-blur">
              <div className="flex items-center gap-3">
                <Equalizer active bars={6} />
                <span className="text-xs font-medium text-[var(--color-ink-soft)]">
                  Nexa · narrating
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Voice marquee strip */}
      <div className="relative border-y border-[var(--color-line)] bg-[var(--color-cream-deep)] py-5">
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
          {VOICE_STRIP.map((v, i) => (
            <span
              key={i}
              className="font-display text-2xl italic text-[var(--color-ink-muted)]"
            >
              {v}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
