import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * Pill tag (docs/DESIGN.md tags = 9999px). Used for voice traits, plan
 * labels, and metadata chips. Two tones:
 *
 *  - soft    : taupe fill, smoke text (default, quiet)
 *  - outline : hairline border on canvas
 */
type Tone = "soft" | "outline";

const TONES: Record<Tone, string> = {
  soft: "bg-[var(--color-warm-taupe)] text-[var(--color-graphite)]",
  outline: "border border-[var(--color-stone)] text-[var(--color-graphite)]",
};

export function Badge({
  tone = "soft",
  className,
  ...rest
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-5",
        TONES[tone],
        className
      )}
      {...rest}
    />
  );
}
