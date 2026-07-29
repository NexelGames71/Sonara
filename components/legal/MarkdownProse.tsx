"use client";

/**
 * MarkdownProse — a compact Markdown renderer for legal/policy bodies. Supports
 * ## / ### headings (with ids for the TOC), bullet lists, blockquote callouts,
 * paragraphs, and inline **bold**, `code`, and [links](/href) (links preserved,
 * unlike the docs block importer which flattens them).
 */

import Link from "next/link";
import { IonIcon } from "@/components/IonIcon";
import { H2, H3, P, UL } from "./LegalShell";
import type { ReactNode } from "react";

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** Parse inline markdown (links, bold, code) into React nodes. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      const href = m[2];
      const label = m[1];
      out.push(
        href.startsWith("/") ? (
          <Link key={key++} href={href} className="text-[var(--color-violet-spark)] underline underline-offset-2 hover:opacity-80">
            {label}
          </Link>
        ) : (
          <a key={key++} href={href} className="text-[var(--color-violet-spark)] underline underline-offset-2 hover:opacity-80">
            {label}
          </a>
        )
      );
    } else if (m[3] !== undefined) {
      out.push(<strong key={key++} className="font-semibold text-[var(--color-ink)]">{m[3]}</strong>);
    } else if (m[4] !== undefined) {
      out.push(
        <code key={key++} className="rounded bg-[var(--color-warm-taupe)] px-1.5 py-0.5 font-mono text-[13px] text-[var(--color-ink)]">
          {m[4]}
        </code>
      );
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function MarkdownProse({ md }: { md: string }) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Headings
    const h = line.match(/^(#{2,6})\s+(.*)$/);
    if (h) {
      const text = h[2].trim();
      out.push(h[1].length === 2 ? <H2 key={key++}>{text}</H2> : <H3 key={key++}>{text}</H3>);
      i++;
      continue;
    }

    // Blockquote → note callout
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      out.push(
        <div key={key++} className="flex gap-3 rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-warm-taupe)] p-3.5 text-[13.5px] leading-relaxed text-[var(--color-graphite)]">
          <IonIcon name="information-circle-outline" size={18} className="mt-0.5 shrink-0 text-[var(--color-violet-spark)]" />
          <span>{inline(buf.join(" ").trim())}</span>
        </div>
      );
      continue;
    }

    // List
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
        i++;
      }
      out.push(
        <UL key={key++}>
          {items.map((it, idx) => (
            <li key={idx}>{inline(it)}</li>
          ))}
        </UL>
      );
      continue;
    }

    // Paragraph (gather wrapped lines)
    const para: string[] = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{2,6}\s|>\s?|\s*[-*+]\s)/.test(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    out.push(<P key={key++}>{inline(para.join(" "))}</P>);
  }

  return <>{out}</>;
}

export { slug };
