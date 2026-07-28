import { cn } from "@/lib/cn";

export function FlagIcon({
  country,
  label,
  className,
}: {
  country?: string | null;
  label?: string;
  className?: string;
}) {
  const normalized = (country || "").trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(normalized)) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "inline-block h-3 w-4 rounded-[2px] border border-[var(--color-stone)] bg-[var(--color-warm-taupe)] align-[-1px]",
          className
        )}
      />
    );
  }

  return (
    <span
      aria-label={label}
      role={label ? "img" : undefined}
      className={cn(
        "fi inline-block h-3 w-4 rounded-[2px] align-[-1px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)]",
        `fi-${normalized}`,
        className
      )}
    />
  );
}
