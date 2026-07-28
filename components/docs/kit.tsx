"use client";

/**
 * Docs content kit — the MDX-style primitives every docs page is built from.
 * Headings render real `id`s (slugged from their text) so the on-this-page TOC
 * and scroll-spy in DocPage can find them.
 */

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { IonIcon } from "@/components/IonIcon";
import { CodeBlock } from "@/components/developers/CodeBlock";

export function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  return "";
}

export function H2({ children }: { children: ReactNode }) {
  const id = slug(textOf(children));
  return (
    <h2 id={id} className="group scroll-mt-24 pt-4 font-display text-2xl text-[var(--color-ink)]">
      <a href={`#${id}`} className="no-underline">
        {children}
        <span className="ml-2 text-[var(--color-ash)] opacity-0 transition-opacity group-hover:opacity-100">
          #
        </span>
      </a>
    </h2>
  );
}

export function H3({ children }: { children: ReactNode }) {
  const id = slug(textOf(children));
  return (
    <h3 id={id} className="scroll-mt-24 pt-2 text-[15px] font-semibold text-[var(--color-ink)]">
      {children}
    </h3>
  );
}

export function Lead({ children }: { children: ReactNode }) {
  return <p className="text-[16px] leading-relaxed text-[var(--color-graphite)]">{children}</p>;
}

export function P({ children }: { children: ReactNode }) {
  return <p className="text-[14px] leading-relaxed text-[var(--color-graphite)]">{children}</p>;
}

export function UL({ children }: { children: ReactNode }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-[var(--color-graphite)]">
      {children}
    </ul>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-[var(--color-warm-taupe)] px-1.5 py-0.5 font-mono text-[12.5px] text-[var(--color-ink)]">
      {children}
    </code>
  );
}

export function A({ href, children }: { href: string; children: ReactNode }) {
  const internal = href.startsWith("/");
  const cls = "text-[var(--color-violet-spark)] underline underline-offset-2 hover:opacity-80";
  return internal ? (
    <Link href={href} className={cls}>
      {children}
    </Link>
  ) : (
    <a href={href} className={cls} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

// --- Callout ---------------------------------------------------------------
const CALLOUT: Record<string, { icon: string; ring: string; tint: string }> = {
  info: { icon: "information-circle-outline", ring: "#7aa2ff", tint: "rgba(122,162,255,0.12)" },
  tip: { icon: "bulb-outline", ring: "#3ecf96", tint: "rgba(62,207,150,0.13)" },
  warning: { icon: "warning-outline", ring: "#f0b429", tint: "rgba(240,180,41,0.14)" },
  note: { icon: "reader-outline", ring: "#b8b0a4", tint: "rgba(255,255,255,0.05)" },
};

export function Callout({
  type = "info",
  title,
  children,
}: {
  type?: "info" | "tip" | "warning" | "note";
  title?: string;
  children: ReactNode;
}) {
  const c = CALLOUT[type];
  return (
    <div
      className="flex gap-3 rounded-[var(--radius-card)] border p-3.5"
      style={{ borderColor: "var(--color-stone)", background: c.tint }}
    >
      <IonIcon name={c.icon} size={18} style={{ color: c.ring, marginTop: 1 }} />
      <div className="min-w-0 space-y-1 text-[13.5px] leading-relaxed text-[var(--color-graphite)]">
        {title && <div className="font-semibold text-[var(--color-ink)]">{title}</div>}
        {children}
      </div>
    </div>
  );
}

// --- Cards -----------------------------------------------------------------
export function CardGrid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return (
    <div className={`grid gap-3 ${cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
      {children}
    </div>
  );
}

export function DocCard({
  icon,
  title,
  children,
  href,
}: {
  icon: string;
  title: string;
  children: ReactNode;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="group block rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4 transition-colors hover:border-[var(--color-ink)]"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-warm-taupe)] text-[var(--color-ink)] group-hover:bg-[var(--color-ink)] group-hover:text-[var(--color-eggshell)]">
        <IonIcon name={icon} size={18} />
      </span>
      <div className="mt-3 text-sm font-semibold text-[var(--color-ink)]">{title}</div>
      <div className="mt-1 text-[13px] leading-relaxed text-[var(--color-smoke)]">{children}</div>
    </Link>
  );
}

// --- Steps -----------------------------------------------------------------
export function Steps({ children }: { children: ReactNode }) {
  return <ol className="space-y-4 border-l border-[var(--color-stone)] pl-6">{children}</ol>;
}

export function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="relative">
      <span className="absolute -left-[31px] flex h-3 w-3 items-center justify-center rounded-full bg-[var(--color-ink)] ring-4 ring-[var(--color-eggshell)]" />
      <div className="text-sm font-semibold text-[var(--color-ink)]">{title}</div>
      <div className="mt-1.5 space-y-2 text-[14px] leading-relaxed text-[var(--color-graphite)]">
        {children}
      </div>
    </li>
  );
}

// --- Param + property tables ----------------------------------------------
export function ParamField({
  name,
  type,
  required,
  children,
}: {
  name: string;
  type: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="border-b border-[var(--color-stone)] py-3 last:border-b-0">
      <div className="flex flex-wrap items-baseline gap-2">
        <code className="font-mono text-[13px] font-semibold text-[var(--color-ink)]">{name}</code>
        <span className="font-mono text-[12px] text-[var(--color-smoke)]">{type}</span>
        <span
          className={`text-[11px] ${
            required ? "text-[var(--color-ember-orange)]" : "text-[var(--color-ash)]"
          }`}
        >
          {required ? "required" : "optional"}
        </span>
      </div>
      <div className="mt-1 text-[13.5px] leading-relaxed text-[var(--color-graphite)]">
        {children}
      </div>
    </div>
  );
}

export function ParamTable({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] px-4">
      {children}
    </div>
  );
}

export function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-[var(--color-stone)]">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-[var(--color-stone)] bg-[var(--color-warm-taupe)]">
            {head.map((h, i) => (
              <th key={i} className="px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-smoke)]">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-[var(--color-stone)] last:border-b-0">
              {r.map((c, j) => (
                <td key={j} className="px-4 py-2.5 align-top text-[var(--color-graphite)]">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// --- Tabbed code group -----------------------------------------------------
export function CodeGroup({ tabs }: { tabs: { label: string; lang: string; code: string }[] }) {
  const [i, setI] = useState(0);
  return (
    <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-stone)]">
      <div className="flex gap-1 border-b border-[var(--color-stone)] bg-[var(--color-warm-taupe)] px-2 py-1.5">
        {tabs.map((t, idx) => (
          <button
            key={t.label}
            onClick={() => setI(idx)}
            className={`rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors ${
              i === idx
                ? "bg-[var(--color-eggshell)] text-[var(--color-ink)]"
                : "text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <CodeBlock code={tabs[i].code} lang={tabs[i].lang} />
    </div>
  );
}

export { CodeBlock };
