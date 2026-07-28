/**
 * FeatureGrid — the "Why Sonara" section with six feature tiles. The
 * default content is the original six; consumers can pass their own
 * via the `features` prop.
 */
export function FeatureGrid({
  features = DEFAULT_FEATURES,
}: {
  features?: { t: string; d: string }[];
}) {
  return (
    <section id="features" className="mx-auto max-w-6xl px-6 py-24 md:py-32">
      <div className="max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--color-taupe-deep)]">
          Why Sonara
        </p>
        <h2 className="font-display mt-4 text-[clamp(2rem,4vw,3.25rem)] leading-tight text-[var(--color-ink)]">
          Voices that sound like people, not robots.
        </h2>
      </div>
      <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-[var(--color-line)] bg-[var(--color-line)] sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <div key={f.t} className="bg-[var(--color-paper)] p-8">
            <div className="mb-5 h-9 w-9 rounded-full border border-[var(--color-line)] bg-[var(--color-cream)]" />
            <h3 className="font-display text-xl text-[var(--color-ink)]">{f.t}</h3>
            <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-ink-muted)]">
              {f.d}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

const DEFAULT_FEATURES = [
  {
    t: "Natural prosody",
    d: "Flow-matching models capture rhythm, breath, and emphasis — the cadence of real speech.",
  },
  {
    t: "Instant cloning",
    d: "Bring your own voice with seconds of reference audio. Zero-shot, no fine-tuning required.",
  },
  {
    t: "Six signature voices",
    d: "From warm narrators to calm assistants — a curated catalog ready for any project.",
  },
  {
    t: "Studio control",
    d: "Adjust speed, pick voices, and iterate until every line lands exactly right.",
  },
  {
    t: "Built for builders",
    d: "A clean REST API streams WAV audio straight into your app or pipeline.",
  },
  {
    t: "Private by design",
    d: "Run the model on your own infrastructure. Your text never leaves your network.",
  },
];
