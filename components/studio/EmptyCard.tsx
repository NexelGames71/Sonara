"use client";

import { IonIcon } from "../IonIcon";

/**
 * EmptyCard — centered icon + title + description card with no CTA.
 * Used by the in-page "Templates" and "Assets" views inside the
 * studio. Distinct from ComingSoonCard because that one has an
 * "Open Studio" CTA — keeping them separate avoids a "looks the
 * same but isn't" trap.
 */
export function EmptyCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-10 text-center shadow-sm">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-cream-deep)] text-[var(--color-ink)]">
        <IonIcon name={icon} size={32} />
      </div>
      <h2 className="mb-2 font-display text-2xl text-[var(--color-ink)]">
        {title}
      </h2>
      <p className="mx-auto max-w-md text-sm text-[var(--color-ink-soft)]">
        {description}
      </p>
    </div>
  );
}
