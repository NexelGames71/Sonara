"use client";

/**
 * LegalShell — a clean, theme-aware reading layout for policy pages (Terms,
 * Privacy, Product Terms, Data Use). Top bar + a left nav that links the four
 * documents + a prose column. Public (no auth). Prose primitives are exported
 * so each page writes plain, consistent content.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { IonIcon } from "@/components/IonIcon";

export const LEGAL_NAV: { href: string; label: string }[] = [
  { href: "/legal/terms", label: "Terms of Service" },
  { href: "/legal/privacy", label: "Privacy Policy" },
  { href: "/legal/product-terms", label: "Product Terms" },
  { href: "/legal/data-use", label: "Data Use" },
];

export function LegalShell({
  title,
  updated,
  nav = LEGAL_NAV,
  children,
}: {
  title: string;
  updated: string;
  nav?: { href: string; label: string }[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const articleRef = useRef<HTMLDivElement | null>(null);
  const [toc, setToc] = useState<{ id: string; text: string }[]>([]);
  const [active, setActive] = useState("");

  useEffect(() => {
    const nodes = articleRef.current?.querySelectorAll("h2[id]");
    if (!nodes) return;
    setToc(Array.from(nodes).map((n) => ({ id: n.id, text: n.textContent ?? "" })));
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-15% 0px -75% 0px" }
    );
    nodes.forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, [children]);

  return (
    <div className="min-h-screen bg-[var(--color-eggshell)] text-[var(--color-ink)]">
      {/* Top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--color-stone)] bg-[var(--color-eggshell)]/90 px-4 backdrop-blur-md md:px-6">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/sonara-icon.png" alt="Sonara" width={26} height={26} className="h-[26px] w-[26px] rounded-full object-cover" />
          <span className="font-display text-[1.15rem] tracking-tight">Sonara</span>
          <span className="rounded-full bg-[var(--color-warm-taupe)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-graphite)]">Legal</span>
        </Link>
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90"
        >
          Back to app
          <IonIcon name="arrow-forward-outline" size={14} />
        </Link>
      </header>

      <div className="mx-auto flex max-w-6xl gap-10 px-4 md:px-6">
        {/* Doc nav */}
        <aside className="sticky top-14 hidden h-max w-52 shrink-0 py-8 lg:block">
          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ash)]">Policies</div>
          <nav className="space-y-0.5">
            {nav.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`block rounded-lg px-3 py-1.5 text-[13.5px] transition-colors ${
                  pathname === l.href
                    ? "bg-[var(--color-warm-taupe)] font-medium text-[var(--color-ink)]"
                    : "text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]/60 hover:text-[var(--color-ink)]"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </aside>

        {/* Article */}
        <article className="min-w-0 max-w-3xl flex-1 py-8 pb-24">
          <h1 className="font-display text-4xl text-[var(--color-ink)]">{title}</h1>
          <p className="mt-2 text-sm text-[var(--color-smoke)]">Last updated: {updated}</p>

          <div ref={articleRef} className="mt-8 space-y-5">
            {children}
          </div>

          {/* Cross links */}
          <div className="mt-12 grid gap-2 border-t border-[var(--color-stone)] pt-6 sm:grid-cols-2">
            {nav.filter((l) => l.href !== pathname).map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="flex items-center justify-between rounded-[var(--radius-card)] border border-[var(--color-stone)] px-4 py-3 text-sm font-medium text-[var(--color-graphite)] transition-colors hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
              >
                {l.label}
                <IonIcon name="arrow-forward-outline" size={14} />
              </Link>
            ))}
          </div>
        </article>

        {/* On this page */}
        <aside className="sticky top-14 hidden h-max w-52 shrink-0 py-8 xl:block">
          {toc.length > 0 && (
            <>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-smoke)]">On this page</div>
              <nav className="space-y-0.5 border-l border-[var(--color-stone)]">
                {toc.map((h) => (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    className={`-ml-px block border-l-2 py-1 pl-3 text-[13px] transition-colors ${
                      active === h.id
                        ? "border-[var(--color-ink)] font-medium text-[var(--color-ink)]"
                        : "border-transparent text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
                    }`}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

// --- Prose primitives ------------------------------------------------------
function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function H2({ children }: { children: ReactNode }) {
  const id = slug(String(children));
  return (
    <h2 id={id} className="scroll-mt-20 pt-6 font-display text-2xl text-[var(--color-ink)]">
      {children}
    </h2>
  );
}

export function H3({ children }: { children: ReactNode }) {
  return <h3 className="pt-3 text-[15px] font-semibold text-[var(--color-ink)]">{children}</h3>;
}

export function P({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-relaxed text-[var(--color-graphite)]">{children}</p>;
}

export function UL({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-[var(--color-graphite)]">{children}</ul>;
}

export function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="text-[var(--color-violet-spark)] underline underline-offset-2 hover:opacity-80">
      {children}
    </a>
  );
}
