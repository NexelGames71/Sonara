/**
 * AIMotionShowcase — the "Watch the model think" two-column section
 * with the GIF visualization on the right.
 */
export function AIMotionShowcase() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24 md:py-32">
      <div className="grid items-center gap-12 md:grid-cols-2">
        <div className="order-2 md:order-1">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--color-taupe-deep)]">
            AI in motion
          </p>
          <h2 className="font-display mt-4 text-[clamp(2rem,4vw,3.25rem)] leading-tight text-[var(--color-ink)]">
            Watch the model think.
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-[var(--color-ink-soft)]">
            Every word is shaped by a flow-matching diffusion process —
            turning raw text into waveforms that breathe, pause, and emote
            just like a human voice.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {["Flow-matching", "Real-time", "Expressive"].map((t) => (
              <span
                key={t}
                className="rounded-full border border-[var(--color-line)] bg-[var(--color-paper)] px-4 py-1.5 text-xs font-medium text-[var(--color-ink-muted)]"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="order-1 md:order-2 flex justify-center">
          <div className="relative overflow-hidden rounded-3xl border border-[var(--color-line)] bg-[var(--color-paper)] shadow-[var(--shadow-lift)]">
            <img
              src="/gif/ai-motion.gif"
              alt="AI motion visualization showing the Sonara model generating speech"
              width={420}
              height={420}
              className="h-auto w-full max-w-[420px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
