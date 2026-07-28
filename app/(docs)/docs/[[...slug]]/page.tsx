"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { IonIcon } from "@/components/IonIcon";
import { DocPage } from "@/components/docs/DocPage";
import { BlockRenderer } from "@/components/docs/BlockRenderer";
import { useDocsNav } from "@/components/docs/DocsNavContext";
import { fetchDoc, adjacentTo, type DocArticle } from "@/lib/docs";

/** Renders one documentation article by slug. `/docs` defaults to the first. */
export default function DocsArticlePage() {
  const params = useParams();
  const { groups } = useDocsNav();
  const raw = params?.slug;
  const slug = Array.isArray(raw) ? raw[0] : raw;

  const [article, setArticle] = useState<DocArticle | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "not-found" | "error">("loading");

  // Fall back to the first nav item when at /docs with no slug.
  const effectiveSlug = slug || groups[0]?.items[0]?.slug || "introduction";

  useEffect(() => {
    setState("loading");
    fetchDoc(effectiveSlug)
      .then((a) => {
        setArticle(a);
        setState("ready");
      })
      .catch((e) => setState(e?.message === "not-found" ? "not-found" : "error"));
  }, [effectiveSlug]);

  if (state === "loading") {
    return (
      <div className="max-w-3xl animate-pulse space-y-4">
        <div className="h-9 w-1/2 rounded bg-[var(--color-warm-taupe)]" />
        <div className="h-4 w-3/4 rounded bg-[var(--color-warm-taupe)]" />
        <div className="mt-8 h-40 rounded-[var(--radius-card)] bg-[var(--color-warm-taupe)]" />
      </div>
    );
  }

  if (state === "not-found" || state === "error") {
    return (
      <div className="max-w-3xl rounded-[var(--radius-card)] border border-[var(--color-stone)] p-10 text-center">
        <IonIcon name="document-outline" size={28} className="text-[var(--color-ash)]" />
        <h1 className="mt-3 font-display text-2xl text-[var(--color-ink)]">
          {state === "not-found" ? "Page not found" : "Couldn’t load this page"}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-smoke)]">
          {state === "not-found"
            ? "This article doesn’t exist or hasn’t been published yet."
            : "The docs service didn’t respond. Try again in a moment."}
        </p>
        <Link
          href="/docs"
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-eggshell)]"
        >
          <IonIcon name="arrow-back-outline" size={14} />
          Back to docs
        </Link>
      </div>
    );
  }

  const a = article!;
  const { prev, next } = adjacentTo(groups, a.slug);

  return (
    <DocPage
      title={a.title}
      description={a.description}
      prev={prev ? { title: prev.title, href: `/docs/${prev.slug}` } : undefined}
      next={next ? { title: next.title, href: `/docs/${next.slug}` } : undefined}
    >
      <BlockRenderer blocks={a.blocks} />
    </DocPage>
  );
}
