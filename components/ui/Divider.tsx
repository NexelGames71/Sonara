import { cn } from "@/lib/cn";

/**
 * Hairline divider — 1px stone line (docs/DESIGN.md's most common
 * separator). Preferred over whitespace when sections need an explicit
 * edge. Horizontal by default; pass orientation="vertical" for rails.
 */
export function Divider({
  orientation = "horizontal",
  className,
}: {
  orientation?: "horizontal" | "vertical";
  className?: string;
}) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={cn(
        "bg-[var(--color-stone)]",
        orientation === "vertical" ? "w-px self-stretch" : "h-px w-full",
        className
      )}
    />
  );
}
