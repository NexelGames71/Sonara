import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Pill button — the system's signature component (docs/DESIGN.md).
 * 9999px radius, Inter 500. Three variants form the entire button
 * hierarchy; do not introduce colored fills.
 *
 *  - filled  : black fill, white text — primary action
 *  - outline : eggshell fill, ink text, hairline border — secondary
 *  - ghost   : transparent until hover — tertiary / nav
 *
 * Polymorphic-lite: pass `href` to render a Next <Link>, otherwise a
 * <button>. Keeps call sites terse without a full `asChild` slot API.
 */
type Variant = "filled" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  filled:
    "bg-[var(--color-ink)] text-[var(--color-paper)] border border-[var(--color-stone)] hover:opacity-90",
  outline:
    "bg-[var(--color-eggshell)] text-[var(--color-ink)] border border-[var(--color-stone)] hover:bg-[var(--color-warm-taupe)]",
  ghost:
    "bg-transparent text-[var(--color-ink)] hover:bg-[var(--color-warm-taupe)]",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-9 px-4 text-sm",
  lg: "h-11 px-5 text-[15px]",
};

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-medium leading-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ink)]/20 disabled:cursor-not-allowed disabled:opacity-50";

type CommonProps = {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    href?: undefined;
  };

type LinkProps = CommonProps & {
  href: string;
  onClick?: () => void;
};

export function Button(props: ButtonProps | LinkProps) {
  const { variant = "filled", size = "md", className, children } = props;
  const classes = cn(BASE, VARIANTS[variant], SIZES[size], className);

  if ("href" in props && props.href !== undefined) {
    return (
      <Link href={props.href} onClick={props.onClick} className={classes}>
        {children}
      </Link>
    );
  }

  const { variant: _v, size: _s, className: _c, children: _ch, ...rest } =
    props as ButtonProps;
  return (
    <button className={classes} {...rest}>
      {children}
    </button>
  );
}
