import Link from "next/link";
import { IonIcon } from "../IonIcon";

/** Voice-detail back link. Used both at the top of the page and inside
 *  the error state. Renders the same arrow + "All voices" label. */
export function BackLink({ href = "/voices" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-ink-soft)] transition-colors hover:text-[var(--color-ink)]"
    >
      <IonIcon name="arrow-back-outline" size={14} />
      All voices
    </Link>
  );
}
