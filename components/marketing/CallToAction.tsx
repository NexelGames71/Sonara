import Link from "next/link";

/** CallToAction — the dark rounded "Start speaking in seconds" block. */
export function CallToAction() {
  return (
    <section id="pricing" className="mx-auto max-w-6xl px-6 py-24 md:py-32">
      <div className="relative overflow-hidden rounded-[2rem] border border-[var(--color-line)] bg-[var(--color-ink)] px-8 py-16 text-center md:px-16 md:py-24">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              "radial-gradient(circle at 50% 0%, rgba(3,124,254,0.25), transparent 60%)",
          }}
        />
        <div className="relative">
          <h2 className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-tight text-[var(--color-cream)]">
            Start speaking in seconds.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-base text-[var(--color-cream)]/70">
            Open the Studio, pick a voice, and generate your first clip — free.
          </p>
          <Link
            href="/studio"
            className="mt-9 inline-block rounded-full bg-[var(--color-cream)] px-8 py-3.5 text-sm font-medium text-[var(--color-ink)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            Open the Studio →
          </Link>
        </div>
      </div>
    </section>
  );
}
