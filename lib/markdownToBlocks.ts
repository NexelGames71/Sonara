/**
 * markdownToBlocks — convert a Markdown document into the docs CMS block model,
 * so an admin can import a `.md` file and get an editable page instantly instead
 * of building blocks by hand.
 *
 * Supported: ATX headings (# → title, ## → H2, ### + → H3), fenced code
 * (```lang), tables (| … |), blockquotes incl. GitHub admonitions
 * (> [!NOTE|TIP|WARNING|INFO]), bullet/numbered lists, images (![alt](url)),
 * horizontal rules, and paragraphs. Inline emphasis/links are flattened to text
 * (blocks store plain text).
 */

export type ParsedBlock = { type: string; [k: string]: unknown };
export type ParsedDoc = { title: string; description: string; blocks: ParsedBlock[] };

const ADMONITION: Record<string, string> = {
  NOTE: "note",
  TIP: "tip",
  WARNING: "warning",
  CAUTION: "warning",
  IMPORTANT: "info",
  INFO: "info",
};

/** Flatten inline Markdown (links, emphasis, inline code) to plain text. */
function inline(s: string): string {
  return s
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1") // images → alt
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // links → text
    .replace(/`([^`]+)`/g, "$1") // inline code
    .replace(/(\*\*|__)(.*?)\1/g, "$2") // bold
    .replace(/(\*|_)(.*?)\1/g, "$2") // italic
    .trim();
}

function splitRow(line: string): string[] {
  let l = line.trim();
  if (l.startsWith("|")) l = l.slice(1);
  if (l.endsWith("|")) l = l.slice(0, -1);
  return l.split("|").map((c) => inline(c.trim()));
}

const isTableSep = (line?: string) =>
  !!line && /^\s*\|?[\s:]*-{2,}[\s:|-]*\|?\s*$/.test(line) && line.includes("-");

export function markdownToBlocks(md: string): ParsedDoc {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const blocks: ParsedBlock[] = [];
  let title = "";
  let i = 0;

  const blockStart = (l: string) =>
    /^```/.test(l) ||
    /^#{1,6}\s+/.test(l) ||
    /^(-{3,}|\*{3,}|_{3,})\s*$/.test(l) ||
    /^>\s?/.test(l) ||
    /^\s*([-*+]|\d+\.)\s+/.test(l) ||
    /^!\[[^\]]*\]\([^)]+\)\s*$/.test(l);

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code
    if (/^```/.test(line)) {
      const lang = line.replace(/^```/, "").trim() || "text";
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++; // closing fence
      blocks.push({ type: "code", lang, code: buf.join("\n") });
      continue;
    }

    // Heading
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const text = inline(h[2]);
      if (level === 1 && !title) {
        title = text; // first H1 becomes the page title, not a block
      } else {
        blocks.push({ type: "heading", level: level <= 2 ? 2 : 3, text });
      }
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push({ type: "divider" });
      i++;
      continue;
    }

    // Image on its own line
    const img = line.match(/^!\[([^\]]*)\]\(([^)]+)\)\s*$/);
    if (img) {
      blocks.push({ type: "image", alt: img[1], url: img[2] });
      i++;
      continue;
    }

    // Blockquote / admonition callout
    if (/^>\s?/.test(line)) {
      const quote: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }
      let variant = "note";
      let calloutTitle: string | undefined;
      const first = quote[0]?.trim() ?? "";
      const adm = first.match(/^\[!(\w+)\]\s*(.*)$/i);
      if (adm) {
        variant = ADMONITION[adm[1].toUpperCase()] ?? "note";
        calloutTitle = adm[2] ? inline(adm[2]) : undefined;
        quote.shift();
      }
      const text = quote.join("\n").trim();
      blocks.push({ type: "callout", variant, ...(calloutTitle ? { title: calloutTitle } : {}), text: inline(text) });
      continue;
    }

    // Table
    if (line.includes("|") && isTableSep(lines[i + 1])) {
      const head = splitRow(line);
      i += 2; // header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", head, rows });
      continue;
    }

    // List (consecutive bullet/numbered items)
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
        items.push(inline(lines[i].replace(/^\s*([-*+]|\d+\.)\s+/, "")));
        i++;
      }
      blocks.push({ type: "list", items });
      continue;
    }

    // Paragraph (gather wrapped lines until a blank line or a new block)
    const para: string[] = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !blockStart(lines[i])) {
      para.push(lines[i]);
      i++;
    }
    blocks.push({ type: "paragraph", text: inline(para.join(" ")) });
  }

  return { title, description: "", blocks };
}
