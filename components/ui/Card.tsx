import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * Surface card (docs/DESIGN.md). Three surface treatments:
 *
 *  - raised   : warm taupe fill, no border, no shadow (the dominant pattern)
 *  - bordered : eggshell fill + 1px stone hairline (default)
 *  - elevated : eggshell fill + whisper shadow, used sparingly
 *
 * Radius defaults to 20px (`--radius-card`); pass size="lg" for 24px.
 */
type Surface = "raised" | "bordered" | "elevated";

const SURFACES: Record<Surface, string> = {
  raised: "bg-[var(--color-warm-taupe)]",
  bordered: "bg-[var(--color-eggshell)] border border-[var(--color-stone)]",
  elevated:
    "bg-[var(--color-eggshell)] border border-[var(--color-stone)] shadow-[var(--shadow-lift)]",
};

export function Card({
  surface = "bordered",
  size = "md",
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement> & {
  surface?: Surface;
  size?: "md" | "lg";
}) {
  return (
    <div
      className={cn(
        size === "lg" ? "rounded-[var(--radius-card-lg)]" : "rounded-[var(--radius-card)]",
        SURFACES[surface],
        className
      )}
      {...rest}
    />
  );
}
