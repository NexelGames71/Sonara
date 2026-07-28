"use client";

/**
 * DocEditor — the admin block editor for a documentation article. Edits page
 * metadata and an ordered list of typed blocks (add / remove / reorder), with a
 * type-specific form per block and a live preview that renders exactly what the
 * public site will show.
 */

import { useEffect, useState } from "react";
import { IonIcon } from "@/components/IonIcon";
import { BlockRenderer } from "@/components/docs/BlockRenderer";
import type { DocBlock } from "@/lib/docs";
import {
  adminGetDoc,
  adminSaveDoc,
  type AdminDocBlock,
} from "@/lib/admin-api";

type Block = AdminDocBlock;

const GROUPS = ["Get started", "Capabilities", "Voices & models", "Guides", "Developers", "Account"];

const BLOCK_TYPES: { type: string; label: string; icon: string }[] = [
  { type: "heading", label: "Heading", icon: "text-outline" },
  { type: "paragraph", label: "Paragraph", icon: "reorder-four-outline" },
  { type: "list", label: "List", icon: "list-outline" },
  { type: "callout", label: "Callout", icon: "information-circle-outline" },
  { type: "code", label: "Code", icon: "code-slash-outline" },
  { type: "table", label: "Table", icon: "grid-outline" },
  { type: "params", label: "Parameters", icon: "options-outline" },
  { type: "chart", label: "Chart", icon: "bar-chart-outline" },
  { type: "cards", label: "Cards", icon: "albums-outline" },
  { type: "steps", label: "Steps", icon: "footsteps-outline" },
  { type: "image", label: "Image", icon: "image-outline" },
  { type: "divider", label: "Divider", icon: "remove-outline" },
];

function defaultBlock(type: string): Block {
  switch (type) {
    case "heading": return { type, level: 2, text: "Heading" };
    case "paragraph": return { type, text: "" };
    case "list": return { type, items: [""] };
    case "callout": return { type, variant: "info", title: "", text: "" };
    case "code": return { type, tabs: [{ label: "Code", lang: "bash", code: "" }] };
    case "table": return { type, head: ["Column"], rows: [[""]] };
    case "params": return { type, items: [{ name: "", type: "string", required: false, desc: "" }] };
    case "chart": return { type, chart: "area", title: "Chart", unit: "Value", source: "", data: [{ label: "", value: 0 }] };
    case "cards": return { type, items: [{ icon: "document-text-outline", title: "", text: "", href: "" }] };
    case "steps": return { type, items: [{ title: "", text: "" }] };
    case "image": return { type, url: "", alt: "" };
    default: return { type };
  }
}

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

/** Normalize editor blocks to storage shape (collapse single-tab code). */
function normalize(blocks: Block[]): Block[] {
  return blocks.map((b) => {
    if (b.type === "code") {
      const tabs = (b.tabs as { label: string; lang: string; code: string }[]) || [];
      if (tabs.length === 1) return { type: "code", lang: tabs[0].lang, code: tabs[0].code };
      return { type: "code", tabs };
    }
    return b;
  });
}

/** Expand storage-shape blocks into the editor's shape (single code → tabs). */
function expandForEditor(blocks: Block[]): Block[] {
  return blocks.map((b) =>
    b.type === "code" && !b.tabs
      ? { type: "code", tabs: [{ label: "Code", lang: String(b.lang || "bash"), code: String(b.code || "") }] }
      : b
  );
}

export function DocEditor({
  id,
  initial,
  onClose,
  onSaved,
}: {
  id: string | "new";
  /** Pre-fill a NEW article (e.g. imported from Markdown). */
  initial?: { title?: string; description?: string; group?: string; blocks?: Block[] };
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [group, setGroup] = useState(GROUPS[0]);
  const [icon, setIcon] = useState("document-text-outline");
  const [published, setPublished] = useState(true);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    if (id === "new") {
      if (initial) {
        if (initial.title) setTitle(initial.title);
        if (initial.description) setDescription(initial.description);
        if (initial.group) setGroup(initial.group);
        setBlocks(initial.blocks?.length ? expandForEditor(initial.blocks) : [{ type: "paragraph", text: "" }]);
      } else {
        setBlocks([{ type: "paragraph", text: "" }]);
      }
      return;
    }
    adminGetDoc(id)
      .then((d) => {
        setTitle(d.title);
        setSlug(d.slug);
        setSlugTouched(true);
        setDescription(d.description);
        setGroup(d.group || GROUPS[0]);
        setIcon(d.icon || "document-text-outline");
        setPublished(d.published);
        setBlocks(expandForEditor(d.blocks));
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [id, initial]);

  const effectiveSlug = slugTouched ? slug : slugify(title);

  function patch(i: number, partial: Partial<Block>) {
    setBlocks((bs) => bs.map((b, idx) => (idx === i ? { ...b, ...partial } : b)));
  }
  function move(i: number, dir: -1 | 1) {
    setBlocks((bs) => {
      const j = i + dir;
      if (j < 0 || j >= bs.length) return bs;
      const copy = [...bs];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }
  function remove(i: number) {
    setBlocks((bs) => bs.filter((_, idx) => idx !== i));
  }
  function add(type: string) {
    setBlocks((bs) => [...bs, defaultBlock(type)]);
    setAddOpen(false);
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await adminSaveDoc(
        {
          title,
          slug: effectiveSlug,
          description,
          group,
          icon,
          published,
          blocks: normalize(blocks),
        },
        id === "new" ? undefined : id
      );
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--color-eggshell)]">
      {/* Toolbar */}
      <div className="flex items-center justify-between border-b border-[var(--color-stone)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--color-warm-taupe)]">
            <IonIcon name="arrow-back-outline" size={18} />
          </button>
          <span className="font-display text-lg">{id === "new" ? "New article" : "Edit article"}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPreview((p) => !p)}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium ${
              preview ? "border-[var(--color-ink)] text-[var(--color-ink)]" : "border-[var(--color-stone)] text-[var(--color-graphite)]"
            }`}
          >
            <IonIcon name="eye-outline" size={15} />
            {preview ? "Editing" : "Preview"}
          </button>
          <button
            onClick={save}
            disabled={busy || !title.trim()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)] disabled:opacity-50"
          >
            <IonIcon name="save-outline" size={15} />
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b border-[var(--color-stone)] bg-[rgba(255,71,4,0.06)] px-4 py-2 text-[13px] text-[var(--color-ember-orange)]">
          {error}
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-6">
          {preview ? (
            <article className="space-y-4">
              <h1 className="font-display text-4xl text-[var(--color-ink)]">{title || "Untitled"}</h1>
              {description && <p className="text-[16px] text-[var(--color-smoke)]">{description}</p>}
              <div className="space-y-4 pt-2">
                <BlockRenderer blocks={normalize(blocks) as DocBlock[]} />
              </div>
            </article>
          ) : (
            <div className="space-y-6">
              {/* Metadata */}
              <div className="grid gap-3 rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4 sm:grid-cols-2">
                <Field label="Title" full>
                  <TextInput value={title} onChange={setTitle} placeholder="Article title" />
                </Field>
                <Field label="Slug">
                  <TextInput
                    value={effectiveSlug}
                    onChange={(v) => { setSlug(v); setSlugTouched(true); }}
                    placeholder="url-slug"
                    mono
                  />
                </Field>
                <Field label="Group">
                  <select
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                    className="h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]"
                  >
                    {GROUPS.map((g) => <option key={g}>{g}</option>)}
                  </select>
                </Field>
                <Field label="Icon (ionicon name)">
                  <TextInput value={icon} onChange={setIcon} placeholder="sparkles-outline" mono />
                </Field>
                <Field label="Published">
                  <button
                    onClick={() => setPublished((p) => !p)}
                    className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] ${
                      published ? "border-[var(--color-ink)] text-[var(--color-ink)]" : "border-[var(--color-stone)] text-[var(--color-smoke)]"
                    }`}
                  >
                    <IonIcon name={published ? "checkmark-circle" : "ellipse-outline"} size={16} />
                    {published ? "Published" : "Draft"}
                  </button>
                </Field>
                <Field label="Description" full>
                  <TextArea value={description} onChange={setDescription} rows={2} placeholder="One-line summary shown under the title and in nav cards." />
                </Field>
              </div>

              {/* Blocks */}
              <div className="space-y-3">
                {blocks.map((b, i) => (
                  <BlockCard
                    key={i}
                    index={i}
                    count={blocks.length}
                    block={b}
                    onPatch={(p) => patch(i, p)}
                    onMove={(d) => move(i, d)}
                    onRemove={() => remove(i)}
                  />
                ))}
              </div>

              {/* Add block */}
              <div className="relative">
                <button
                  onClick={() => setAddOpen((o) => !o)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-[var(--color-stone)] px-4 text-[13px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)]"
                >
                  <IonIcon name="add-outline" size={16} /> Add block
                </button>
                {addOpen && (
                  <div className="absolute z-10 mt-2 grid w-[320px] grid-cols-2 gap-1 rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-2 shadow-[var(--shadow-lift)]">
                    {BLOCK_TYPES.map((t) => (
                      <button
                        key={t.type}
                        onClick={() => add(t.type)}
                        className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-[var(--color-warm-taupe)]"
                      >
                        <IonIcon name={t.icon} size={15} className="text-[var(--color-smoke)]" />
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Per-block editor ------------------------------------------------------
function BlockCard({
  index, count, block, onPatch, onMove, onRemove,
}: {
  index: number;
  count: number;
  block: Block;
  onPatch: (p: Partial<Block>) => void;
  onMove: (d: -1 | 1) => void;
  onRemove: () => void;
}) {
  const meta = BLOCK_TYPES.find((t) => t.type === block.type);
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)]">
      <div className="flex items-center justify-between border-b border-[var(--color-stone)] px-3 py-2">
        <div className="flex items-center gap-2 text-[12px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">
          <IonIcon name={meta?.icon || "cube-outline"} size={14} />
          {meta?.label || block.type}
        </div>
        <div className="flex items-center gap-0.5">
          <IconBtn name="chevron-up-outline" disabled={index === 0} onClick={() => onMove(-1)} />
          <IconBtn name="chevron-down-outline" disabled={index === count - 1} onClick={() => onMove(1)} />
          <IconBtn name="trash-outline" danger onClick={onRemove} />
        </div>
      </div>
      <div className="space-y-3 p-3">
        <BlockFields block={block} onPatch={onPatch} />
      </div>
    </div>
  );
}

function BlockFields({ block, onPatch }: { block: Block; onPatch: (p: Partial<Block>) => void }) {
  const b = block as Record<string, unknown>;
  switch (block.type) {
    case "heading":
      return (
        <div className="flex gap-2">
          <select
            value={Number(b.level) || 2}
            onChange={(e) => onPatch({ level: Number(e.target.value) })}
            className="h-9 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2 text-sm"
          >
            <option value={2}>H2</option>
            <option value={3}>H3</option>
          </select>
          <TextInput value={String(b.text || "")} onChange={(v) => onPatch({ text: v })} placeholder="Heading text" />
        </div>
      );
    case "paragraph":
      return <TextArea value={String(b.text || "")} onChange={(v) => onPatch({ text: v })} rows={3} placeholder="Paragraph text" />;
    case "list":
      return (
        <LinesEditor
          value={(b.items as string[]) || []}
          onChange={(items) => onPatch({ items })}
          placeholder="One list item per line"
        />
      );
    case "callout":
      return (
        <>
          <div className="flex gap-2">
            <select
              value={String(b.variant || "info")}
              onChange={(e) => onPatch({ variant: e.target.value })}
              className="h-9 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2 text-sm"
            >
              <option value="info">Info</option>
              <option value="tip">Tip</option>
              <option value="warning">Warning</option>
              <option value="note">Note</option>
            </select>
            <TextInput value={String(b.title || "")} onChange={(v) => onPatch({ title: v })} placeholder="Optional title" />
          </div>
          <TextArea value={String(b.text || "")} onChange={(v) => onPatch({ text: v })} rows={2} placeholder="Callout body" />
        </>
      );
    case "code":
      return <CodeTabsEditor tabs={(b.tabs as CodeTab[]) || []} onChange={(tabs) => onPatch({ tabs })} />;
    case "table":
      return <TableEditor head={(b.head as string[]) || []} rows={(b.rows as string[][]) || []} onChange={(head, rows) => onPatch({ head, rows })} />;
    case "params":
      return <ParamsEditor items={(b.items as ParamItem[]) || []} onChange={(items) => onPatch({ items })} />;
    case "chart":
      return <ChartEditor block={b} onPatch={onPatch} />;
    case "cards":
      return <CardsEditor items={(b.items as CardItem[]) || []} onChange={(items) => onPatch({ items })} />;
    case "steps":
      return <StepsEditor items={(b.items as StepItem[]) || []} onChange={(items) => onPatch({ items })} />;
    case "image":
      return (
        <>
          <TextInput value={String(b.url || "")} onChange={(v) => onPatch({ url: v })} placeholder="Image URL" mono />
          <TextInput value={String(b.alt || "")} onChange={(v) => onPatch({ alt: v })} placeholder="Alt text" />
        </>
      );
    case "divider":
      return <div className="text-[13px] text-[var(--color-smoke)]">A horizontal rule. No options.</div>;
    default:
      return null;
  }
}

// --- Type-specific sub-editors --------------------------------------------
type CodeTab = { label: string; lang: string; code: string };
function CodeTabsEditor({ tabs, onChange }: { tabs: CodeTab[]; onChange: (t: CodeTab[]) => void }) {
  const set = (i: number, p: Partial<CodeTab>) => onChange(tabs.map((t, idx) => (idx === i ? { ...t, ...p } : t)));
  return (
    <div className="space-y-2">
      {tabs.map((t, i) => (
        <div key={i} className="rounded-lg border border-[var(--color-stone)] p-2">
          <div className="mb-2 flex gap-2">
            <TextInput value={t.label} onChange={(v) => set(i, { label: v })} placeholder="Tab label (e.g. cURL)" />
            <TextInput value={t.lang} onChange={(v) => set(i, { lang: v })} placeholder="lang" mono />
            {tabs.length > 1 && <IconBtn name="close-outline" onClick={() => onChange(tabs.filter((_, idx) => idx !== i))} />}
          </div>
          <TextArea value={t.code} onChange={(v) => set(i, { code: v })} rows={5} mono placeholder="Code…" />
        </div>
      ))}
      <button
        onClick={() => onChange([...tabs, { label: "Tab", lang: "bash", code: "" }])}
        className="text-[12px] font-medium text-[var(--color-violet-spark)]"
      >
        + Add language tab
      </button>
    </div>
  );
}

function TableEditor({ head, rows, onChange }: { head: string[]; rows: string[][]; onChange: (h: string[], r: string[][]) => void }) {
  return (
    <div className="space-y-2">
      <label className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">Header (comma-separated)</label>
      <TextInput value={head.join(", ")} onChange={(v) => onChange(v.split(",").map((s) => s.trim()), rows)} placeholder="Col A, Col B" />
      <label className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">Rows (one per line, cells separated by |)</label>
      <TextArea
        value={rows.map((r) => r.join(" | ")).join("\n")}
        onChange={(v) => onChange(head, v.split("\n").filter((l) => l.trim()).map((l) => l.split("|").map((c) => c.trim())))}
        rows={4}
        mono
        placeholder="a | b&#10;c | d"
      />
    </div>
  );
}

type ParamItem = { name: string; type: string; required: boolean; desc: string };
function ParamsEditor({ items, onChange }: { items: ParamItem[]; onChange: (i: ParamItem[]) => void }) {
  const set = (i: number, p: Partial<ParamItem>) => onChange(items.map((it, idx) => (idx === i ? { ...it, ...p } : it)));
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--color-stone)] p-2">
          <TextInput value={it.name} onChange={(v) => set(i, { name: v })} placeholder="name" mono className="w-28" />
          <TextInput value={it.type} onChange={(v) => set(i, { type: v })} placeholder="type" mono className="w-24" />
          <label className="flex items-center gap-1 text-[12px] text-[var(--color-smoke)]">
            <input type="checkbox" checked={it.required} onChange={(e) => set(i, { required: e.target.checked })} /> req
          </label>
          <TextInput value={it.desc} onChange={(v) => set(i, { desc: v })} placeholder="description" className="min-w-[160px] flex-1" />
          <IconBtn name="close-outline" onClick={() => onChange(items.filter((_, idx) => idx !== i))} />
        </div>
      ))}
      <AddRow onClick={() => onChange([...items, { name: "", type: "string", required: false, desc: "" }])} label="Add parameter" />
    </div>
  );
}

function ChartEditor({ block, onPatch }: { block: Record<string, unknown>; onPatch: (p: Partial<Block>) => void }) {
  const source = String(block.source || "");
  const data = (block.data as { label: string; value: number }[]) || [];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <select value={String(block.chart || "area")} onChange={(e) => onPatch({ chart: e.target.value })} className="h-9 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2 text-sm">
          <option value="area">Area / line</option>
          <option value="bars">Bars</option>
          <option value="top">Horizontal bars</option>
          <option value="status">Status breakdown</option>
        </select>
        <select value={source} onChange={(e) => onPatch({ source: e.target.value })} className="h-9 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2 text-sm">
          <option value="">Static data</option>
          <option value="live-requests">Live: requests/day</option>
          <option value="live-latency">Live: latency/day</option>
          <option value="live-status">Live: response codes</option>
        </select>
      </div>
      <div className="flex gap-2">
        <TextInput value={String(block.title || "")} onChange={(v) => onPatch({ title: v })} placeholder="Chart title" />
        <TextInput value={String(block.unit || "")} onChange={(v) => onPatch({ unit: v })} placeholder="unit" className="w-28" />
      </div>
      {!source && (
        <>
          <label className="block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">Data (label | value per line)</label>
          <TextArea
            value={data.map((d) => `${d.label} | ${d.value}`).join("\n")}
            onChange={(v) =>
              onPatch({
                data: v.split("\n").filter((l) => l.trim()).map((l) => {
                  const [label, val] = l.split("|");
                  return { label: (label || "").trim(), value: Number((val || "").trim()) || 0 };
                }),
              })
            }
            rows={4}
            mono
            placeholder="Jan | 12&#10;Feb | 34"
          />
        </>
      )}
      {source && <div className="text-[12px] text-[var(--color-smoke)]">Pulls the viewer’s live workspace analytics at render time.</div>}
    </div>
  );
}

type CardItem = { icon: string; title: string; text: string; href: string };
function CardsEditor({ items, onChange }: { items: CardItem[]; onChange: (i: CardItem[]) => void }) {
  const set = (i: number, p: Partial<CardItem>) => onChange(items.map((it, idx) => (idx === i ? { ...it, ...p } : it)));
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-[var(--color-stone)] p-2">
          <div className="flex gap-2">
            <TextInput value={it.icon} onChange={(v) => set(i, { icon: v })} placeholder="icon" mono className="w-40" />
            <TextInput value={it.title} onChange={(v) => set(i, { title: v })} placeholder="Card title" />
            <IconBtn name="close-outline" onClick={() => onChange(items.filter((_, idx) => idx !== i))} />
          </div>
          <div className="flex gap-2">
            <TextInput value={it.text} onChange={(v) => set(i, { text: v })} placeholder="Card text" />
            <TextInput value={it.href} onChange={(v) => set(i, { href: v })} placeholder="/docs/…" mono className="w-40" />
          </div>
        </div>
      ))}
      <AddRow onClick={() => onChange([...items, { icon: "document-text-outline", title: "", text: "", href: "" }])} label="Add card" />
    </div>
  );
}

type StepItem = { title: string; text: string };
function StepsEditor({ items, onChange }: { items: StepItem[]; onChange: (i: StepItem[]) => void }) {
  const set = (i: number, p: Partial<StepItem>) => onChange(items.map((it, idx) => (idx === i ? { ...it, ...p } : it)));
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex gap-2 rounded-lg border border-[var(--color-stone)] p-2">
          <span className="mt-2 text-[12px] text-[var(--color-ash)]">{i + 1}</span>
          <div className="flex-1 space-y-2">
            <TextInput value={it.title} onChange={(v) => set(i, { title: v })} placeholder="Step title" />
            <TextArea value={it.text} onChange={(v) => set(i, { text: v })} rows={2} placeholder="Step detail" />
          </div>
          <IconBtn name="close-outline" onClick={() => onChange(items.filter((_, idx) => idx !== i))} />
        </div>
      ))}
      <AddRow onClick={() => onChange([...items, { title: "", text: "" }])} label="Add step" />
    </div>
  );
}

// --- Primitives ------------------------------------------------------------
function LinesEditor({ value, onChange, placeholder }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  return (
    <TextArea
      value={value.join("\n")}
      onChange={(v) => onChange(v.split("\n").filter((l) => l.length > 0))}
      rows={3}
      placeholder={placeholder}
    />
  );
}

function Field({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <label className={`block ${full ? "sm:col-span-2" : ""}`}>
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">{label}</span>
      {children}
    </label>
  );
}

function TextInput({ value, onChange, placeholder, mono, className = "" }: { value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean; className?: string }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)] ${mono ? "font-mono text-[12.5px]" : ""} ${className}`}
    />
  );
}

function TextArea({ value, onChange, rows = 3, placeholder, mono }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string; mono?: boolean }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      className={`w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 py-2 text-sm outline-none focus:border-[var(--color-ink)] ${mono ? "font-mono text-[12.5px]" : ""}`}
    />
  );
}

function IconBtn({ name, onClick, disabled, danger }: { name: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex h-7 w-7 items-center justify-center rounded-lg disabled:opacity-30 ${danger ? "text-[var(--color-smoke)] hover:text-[var(--color-ember-orange)]" : "text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"}`}
    >
      <IonIcon name={name} size={15} />
    </button>
  );
}

function AddRow({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="text-[12px] font-medium text-[var(--color-violet-spark)]">
      + {label}
    </button>
  );
}
