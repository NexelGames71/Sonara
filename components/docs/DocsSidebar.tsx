"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IonIcon } from "@/components/IonIcon";
import { useDocsNav } from "./DocsNavContext";

/** Left navigation tree for the docs site, with a client-side filter. */
export function DocsSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { groups: navGroups } = useDocsNav();
  const [q, setQ] = useState("");

  const groups = useMemo(() => {
    const withHref = navGroups.map((g) => ({
      title: g.title,
      items: g.items.map((i) => ({ title: i.title, href: `/docs/${i.slug}` })),
    }));
    const needle = q.trim().toLowerCase();
    if (!needle) return withHref;
    return withHref
      .map((g) => ({ ...g, items: g.items.filter((i) => i.title.toLowerCase().includes(needle)) }))
      .filter((g) => g.items.length > 0);
  }, [navGroups, q]);

  return (
    <div className="flex h-full flex-col">
      <div className="relative mb-4">
        <IonIcon
          name="search-outline"
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ash)]"
        />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search docs…"
          className="h-9 w-full rounded-full border border-[var(--color-stone)] bg-[var(--color-eggshell)] pl-9 pr-3 text-[13px] outline-none focus:border-[var(--color-ink)]"
        />
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto pb-8">
        {groups.map((g) => (
          <div key={g.title}>
            <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ash)]">
              {g.title}
            </div>
            <div className="space-y-0.5">
              {g.items.map((i) => {
                const active = pathname === i.href;
                return (
                  <Link
                    key={i.href}
                    href={i.href}
                    onClick={onNavigate}
                    className={`block rounded-lg px-2 py-1.5 text-[13.5px] transition-colors ${
                      active
                        ? "bg-[var(--color-warm-taupe)] font-medium text-[var(--color-ink)]"
                        : "text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]/60 hover:text-[var(--color-ink)]"
                    }`}
                  >
                    {i.title}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
        {groups.length === 0 && (
          <div className="px-2 text-[13px] text-[var(--color-smoke)]">No matches.</div>
        )}
      </nav>
    </div>
  );
}
