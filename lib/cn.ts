/**
 * Minimal className combiner — joins truthy strings with a space.
 * Keeps primitives dependency-free (no clsx/tailwind-merge). Later
 * classes win by ordering, so pass overrides last.
 */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
