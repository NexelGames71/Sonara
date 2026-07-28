/**
 * VoicesHeader — eyebrow + h1 + lede + right-side count text. The
 * count text is the loading-or-N-of-M pill the original page used.
 */
export function VoicesHeader({
  eyebrow = "The library",
  title = "Voice Library",
  description = "Browse Sonara's curated voice catalog. Preview each voice and open it in the Studio when you find one that fits.",
  countText,
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  countText: string;
}) {
  return (
    <header className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--color-smoke)]">
          {eyebrow}
        </p>
        <h1 className="font-display mt-2 text-[clamp(2rem,4vw,2.75rem)] leading-tight text-[var(--color-ink)]">
          {title}
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--color-ink-soft)]">
          {description}
        </p>
      </div>
      <div className="text-xs text-[var(--color-ink-muted)]">{countText}</div>
    </header>
  );
}
