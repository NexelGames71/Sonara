"use client";

import { useState } from "react";
import { IonIcon } from "@/components/IonIcon";

/**
 * CodeBlock — dark, syntax-highlighted code with a copy button. Uses a tiny
 * built-in tokenizer (comments / strings / numbers / CLI flags / keywords /
 * function calls) so there's no highlighter dependency. Tokens are rendered as
 * React text nodes, so there's no HTML-injection surface.
 */
const KEYWORDS = new Set([
  "const", "let", "var", "await", "async", "function", "return", "new",
  "import", "from", "with", "as", "def", "class", "if", "else", "for", "in",
  "not", "and", "or", "true", "false", "null", "True", "False", "None",
]);

const COLORS: Record<string, string> = {
  cmt: "#8b949e", // comment
  str: "#a5d6ff", // string
  num: "#79c0ff", // number
  kw: "#ff7b72", // keyword
  fn: "#d2a8ff", // function call
  flag: "#ffa657", // CLI flag
};

// group order: 1 comment · 2 string · 3 number · 4 flag · 5 word
const HASH =
  /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(--?[A-Za-z][\w-]*)|([A-Za-z_$][\w$]*)/g;
const SLASH =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(--?[A-Za-z][\w-]*)|([A-Za-z_$][\w$]*)/g;

type Tok = { text: string; cls?: keyof typeof COLORS };

function tokenize(code: string, lang: string): Tok[] {
  const re = lang === "js" ? SLASH : HASH;
  re.lastIndex = 0;
  const out: Tok[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m.index > last) out.push({ text: code.slice(last, m.index) });
    if (m[1]) out.push({ text: m[1], cls: "cmt" });
    else if (m[2]) out.push({ text: m[2], cls: "str" });
    else if (m[3]) out.push({ text: m[3], cls: "num" });
    else if (m[4]) out.push({ text: m[4], cls: "flag" });
    else if (m[5]) {
      if (KEYWORDS.has(m[5])) out.push({ text: m[5], cls: "kw" });
      else if (code[re.lastIndex] === "(") out.push({ text: m[5], cls: "fn" });
      else out.push({ text: m[5] });
    }
    last = re.lastIndex;
  }
  if (last < code.length) out.push({ text: code.slice(last) });
  return out;
}

export function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked — ignore */
    }
  }

  const toks = tokenize(code, lang);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={copy}
        aria-label="Copy code"
        className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-medium text-[#e8e6e3] transition-colors hover:bg-white/20"
      >
        <IonIcon name={copied ? "checkmark-outline" : "copy-outline"} size={13} />
        {copied ? "Copied" : "Copy"}
      </button>
      <pre className="overflow-x-auto bg-[#14110e] p-4 pr-16 text-[12px] leading-relaxed text-[#e8e6e3]">
        <code>
          {toks.map((t, i) =>
            t.cls ? (
              <span key={i} style={{ color: COLORS[t.cls] }}>
                {t.text}
              </span>
            ) : (
              <span key={i}>{t.text}</span>
            )
          )}
        </code>
      </pre>
    </div>
  );
}
