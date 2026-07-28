"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { IonIcon } from "@/components/IonIcon";
import { DocsSidebar } from "@/components/docs/DocsSidebar";
import { DocsNavContext } from "@/components/docs/DocsNavContext";
import { fetchDocsNav, type DocNavGroup } from "@/lib/docs";

/**
 * (docs) layout — a standalone documentation shell, independent of the studio
 * chrome. Fetches the nav once and shares it via context; renders a top bar, a
 * sticky left sidebar (a slide-over drawer on mobile), and the article.
 */
export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const [groups, setGroups] = useState<DocNavGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => {
    fetchDocsNav()
      .then(setGroups)
      .catch(() => setGroups([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DocsNavContext.Provider value={{ groups, loading }}>
      <div
        className="min-h-screen bg-[var(--color-eggshell)] text-[var(--color-ink)]"
        style={
          {
            // Dark theme, scoped to the docs site. Every docs component is built
            // on these tokens, so overriding them here cascades the whole surface
            // to dark without touching individual components.
            colorScheme: "dark",
            "--color-eggshell": "#17140f",
            "--color-warm-taupe": "#241f18",
            "--color-stone": "#342d24",
            "--color-ink": "#f5f1ea",
            "--color-graphite": "#cdc5b9",
            "--color-smoke": "#988f83",
            "--color-ash": "#6d645a",
            "--color-violet-spark": "#7aa2ff",
            "--color-ember-orange": "#ff6a3d",
            "--shadow-lift": "0 8px 30px rgba(0,0,0,0.55)",
          } as React.CSSProperties
        }
      >
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--color-stone)] bg-[var(--color-eggshell)]/90 px-4 backdrop-blur-md md:px-6">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setDrawer(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)] lg:hidden"
              aria-label="Open navigation"
            >
              <IonIcon name="menu-outline" size={20} />
            </button>
            <Link href="/docs" className="group flex items-center gap-2">
              <span className="relative inline-flex h-[26px] w-[26px] items-center justify-center overflow-hidden rounded-full">
                {/* Still icon — always visible; animated icon fades in on hover. */}
                <Image
                  src="/sonara-icon.png"
                  alt="Sonara"
                  width={26}
                  height={26}
                  className="h-[26px] w-[26px] rounded-full object-cover"
                />
                <video
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  className="absolute inset-0 h-full w-full rounded-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                >
                  <source src="/videos/sonara-icon-animated.webm" type="video/webm" />
                  <source src="/sonara-icon-animated.mp4" type="video/mp4" />
                </video>
              </span>
              <span className="font-display text-[1.15rem] tracking-tight">Sonara</span>
              <span className="rounded-full bg-[var(--color-warm-taupe)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-graphite)]">
                Docs
              </span>
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/account/developers"
              className="hidden items-center gap-1.5 rounded-full border border-[var(--color-stone)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] sm:inline-flex"
            >
              <IonIcon name="code-slash-outline" size={14} />
              Dashboard
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-3.5 py-1.5 text-[13px] font-medium text-[var(--color-eggshell)] transition-opacity hover:opacity-90"
            >
              Go to app
              <IonIcon name="arrow-forward-outline" size={14} />
            </Link>
          </div>
        </header>

        <div className="mx-auto flex max-w-[1400px] gap-8 px-4 md:px-6">
          {/* Sidebar (desktop) */}
          <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 overflow-y-auto py-8 lg:block">
            <DocsSidebar />
          </aside>

          {/* Content */}
          <main className="min-w-0 flex-1 py-8">{children}</main>
        </div>

        {/* Mobile drawer */}
        {drawer && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="absolute inset-0 bg-black/30"
              onClick={() => setDrawer(false)}
            />
            <div className="absolute left-0 top-0 h-full w-72 overflow-y-auto bg-[var(--color-eggshell)] p-5 shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <span className="font-display text-lg">Documentation</span>
                <button
                  onClick={() => setDrawer(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]"
                  aria-label="Close navigation"
                >
                  <IonIcon name="close-outline" size={20} />
                </button>
              </div>
              <DocsSidebar onNavigate={() => setDrawer(false)} />
            </div>
          </div>
        )}
      </div>
    </DocsNavContext.Provider>
  );
}
