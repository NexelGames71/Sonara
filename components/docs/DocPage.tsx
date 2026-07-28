"use client";

/**
 * DocPage — the article frame every docs page renders into. Owns the header,
 * the auto-generated "On this page" TOC (scanned from the rendered h2/h3 ids),
 * scroll-spy highlighting, and prev/next paging derived from the nav order.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { IonIcon } from "@/components/IonIcon";

type Heading = { id: string; text: string; level: 2 | 3 };
type PageLink = { title: string; href: string };

export function DocPage({
  title,
  description,
  prev,
  next,
  children,
}: {
  title: string;
  description?: string;
  prev?: PageLink;
  next?: PageLink;
  children: ReactNode;
}) {
  const articleRef = useRef<HTMLDivElement | null>(null);
  const [headings, setHeadings] = useState<Heading[]>([]);
  const [active, setActive] = useState<string>("");

  useEffect(() => {
    const nodes = articleRef.current?.querySelectorAll("h2[id], h3[id]");
    if (!nodes) return;
    const hs: Heading[] = [];
    nodes.forEach((n) =>
      hs.push({
        id: n.id,
        text: n.textContent?.replace(/#$/, "").trim() ?? "",
        level: n.tagName === "H2" ? 2 : 3,
      })
    );
    setHeadings(hs);

    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-15% 0px -75% 0px" }
    );
    nodes.forEach((n) => obs.observe(n));
    return () => obs.disconnect();
  }, [children]);

  return (
    <div className="flex gap-10">
      <article className="min-w-0 max-w-3xl flex-1 pb-16">
        <header className="mb-6">
          <h1 className="font-display text-4xl text-[var(--color-ink)]">{title}</h1>
          {description && (
            <p className="mt-2 text-[16px] leading-relaxed text-[var(--color-smoke)]">
              {description}
            </p>
          )}
        </header>

        <div ref={articleRef} className="space-y-4">
          {children}
        </div>

        {/* Prev / next */}
        <div className="mt-12 grid gap-3 border-t border-[var(--color-stone)] pt-6 sm:grid-cols-2">
          {prev ? (
            <Link
              href={prev.href}
              className="group rounded-[var(--radius-card)] border border-[var(--color-stone)] p-3 transition-colors hover:border-[var(--color-ink)]"
            >
              <div className="flex items-center gap-1 text-[12px] text-[var(--color-smoke)]">
                <IonIcon name="arrow-back-outline" size={12} /> Previous
              </div>
              <div className="mt-0.5 text-sm font-medium text-[var(--color-ink)]">{prev.title}</div>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={next.href}
              className="group rounded-[var(--radius-card)] border border-[var(--color-stone)] p-3 text-right transition-colors hover:border-[var(--color-ink)]"
            >
              <div className="flex items-center justify-end gap-1 text-[12px] text-[var(--color-smoke)]">
                Next <IonIcon name="arrow-forward-outline" size={12} />
              </div>
              <div className="mt-0.5 text-sm font-medium text-[var(--color-ink)]">{next.title}</div>
            </Link>
          )}
        </div>
      </article>

      {/* On this page */}
      <aside className="sticky top-20 hidden h-max w-52 shrink-0 xl:block">
        {headings.length > 0 && (
          <>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-smoke)]">
              On this page
            </div>
            <nav className="space-y-0.5 border-l border-[var(--color-stone)]">
              {headings.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className={`-ml-px block border-l-2 py-1 text-[13px] transition-colors ${
                    h.level === 3 ? "pl-6" : "pl-3"
                  } ${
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
  );
}
