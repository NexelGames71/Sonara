"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { LegalShell } from "@/components/legal/LegalShell";
import { MarkdownProse } from "@/components/legal/MarkdownProse";
import { fetchLegal, fetchLegalNav, type LegalDoc, type LegalNavItem } from "@/lib/legal";

export default function LegalDocPage() {
  const params = useParams();
  const raw = params?.slug;
  const slug = Array.isArray(raw) ? raw[0] : raw ?? "terms";

  const [doc, setDoc] = useState<LegalDoc | null>(null);
  const [nav, setNav] = useState<LegalNavItem[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "not-found">("loading");

  useEffect(() => {
    fetchLegalNav().then(setNav).catch(() => setNav([]));
  }, []);

  useEffect(() => {
    setState("loading");
    fetchLegal(slug)
      .then((d) => {
        setDoc(d);
        setState("ready");
      })
      .catch(() => setState("not-found"));
  }, [slug]);

  const navLinks = nav.map((n) => ({ href: `/legal/${n.slug}`, label: n.title }));

  if (state === "not-found") {
    return (
      <LegalShell title="Not found" updated="" nav={navLinks}>
        <p className="text-[15px] text-[var(--color-graphite)]">
          This document doesn&apos;t exist or hasn&apos;t been published.{" "}
          <Link href="/legal/terms" className="text-[var(--color-violet-spark)] underline">
            View our Terms
          </Link>
          .
        </p>
      </LegalShell>
    );
  }

  const updated = doc?.updated_at
    ? new Date(doc.updated_at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : "";

  return (
    <LegalShell title={doc?.title ?? "Loading…"} updated={updated} nav={navLinks}>
      {state === "loading" ? (
        <div className="space-y-3">
          <div className="h-4 w-3/4 animate-pulse rounded bg-[var(--color-warm-taupe)]" />
          <div className="h-4 w-full animate-pulse rounded bg-[var(--color-warm-taupe)]" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-[var(--color-warm-taupe)]" />
        </div>
      ) : (
        <MarkdownProse md={doc?.body_md ?? ""} />
      )}
    </LegalShell>
  );
}
