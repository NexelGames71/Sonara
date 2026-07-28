"use client";

import Link from "next/link";
import { IonIcon } from "../IonIcon";

/**
 * ComingSoonCard — the centered icon + title + description + CTA card
 * used on five product pages (/text-to-speech, /voice-changer,
 * /voice-isolator, /templates, /assets). The CTA defaults to an
 * outlined "Open Studio" link; pass a `cta` to override (e.g. the
 * /text-to-speech page uses a primary clay-colored button).
 */
export function ComingSoonCard({
  icon,
  title,
  description,
  cta,
}: {
  icon: string;
  title: string;
  description: string;
  cta?: React.ReactNode | null;
}) {
  return (
    <div className="mx-auto mt-6 max-w-2xl rounded-[var(--radius-card-lg)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-10 text-center shadow-[var(--shadow-subtle)]">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-warm-taupe)] text-[var(--color-ink)]">
        <IonIcon name={icon} size={32} />
      </div>
      <h2 className="mb-2 font-display text-2xl text-[var(--color-ink)]">
        {title}
      </h2>
      <p className="mx-auto max-w-md text-sm text-[var(--color-smoke)]">
        {description}
      </p>
      {cta ?? <DefaultCta />}
    </div>
  );
}

function DefaultCta() {
  return (
    <Link
      href="/studio"
      className="mt-6 inline-flex items-center gap-2 rounded-full border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-5 py-2.5 text-sm font-medium text-[var(--color-ink)] transition-colors hover:bg-[var(--color-warm-taupe)]"
    >
      Open Studio
      <IonIcon name="arrow-forward-outline" size={16} />
    </Link>
  );
}
