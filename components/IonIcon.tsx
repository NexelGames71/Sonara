"use client";

import { useEffect, useState, SVGProps } from "react";

const ICON_ROOT = "/icons/ionicons/src/svg";

/**
 * Renders an ionicon by name (e.g. "mic", "image").
 *
 * The ionicons SVG files are standalone documents without an `id` on the
 * root <svg>, so <use href="...#icon"> cannot reference them. Instead we
 * fetch the file once, inject its inner markup, and override the stroke
 * color with `currentColor` so the icon inherits text color via CSS.
 */
export function IonIcon({
  name,
  size = 20,
  className = "",
  ...rest
}: {
  name: string;
  size?: number;
  className?: string;
} & SVGProps<SVGSVGElement>) {
  const [markup, setMarkup] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${ICON_ROOT}/${name}.svg`)
      .then((r) => (r.ok ? r.text() : null))
      .then((svg) => {
        if (!active || !svg) return;
        // Extract the inner contents of the <svg>...</svg> document so we
        // can render them inside our own <svg> wrapper (keeps viewBox).
        const inner = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
        setMarkup(inner);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [name]);

  return (
    <svg
      aria-hidden="true"
      role="img"
      width={size}
      height={size}
      viewBox="0 0 512 512"
      className={`inline-block align-middle ${className}`}
      // ionicons use stroke:#000; override so the icon follows text color.
      style={{ stroke: "currentColor", fill: "currentColor" }}
      {...rest}
      dangerouslySetInnerHTML={markup ? { __html: markup } : undefined}
    />
  );
}
