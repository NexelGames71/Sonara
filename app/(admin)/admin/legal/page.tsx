"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IonIcon } from "@/components/IonIcon";
import { MarkdownProse } from "@/components/legal/MarkdownProse";
import {
  adminListLegal,
  adminGetLegal,
  adminSaveLegal,
  adminDeleteLegal,
  type AdminLegalSummary,
} from "@/lib/admin-api";

/** Admin → Legal: create, edit, upload, and delete legal/policy documents. */
export default function AdminLegalPage() {
  const [docs, setDocs] = useState<AdminLegalSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const d = await adminListLegal();
      setDocs(d.docs);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);

  async function togglePublished(doc: AdminLegalSummary) {
    const full = await adminGetLegal(doc.id);
    await adminSaveLegal({ ...full, published: !full.published }, doc.id);
    await reload();
  }
  async function del(doc: AdminLegalSummary) {
    if (!confirm(`Delete “${doc.title}”? This cannot be undone.`)) return;
    await adminDeleteLegal(doc.id);
    await reload();
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-[var(--color-ink)]">Legal</h1>
          <p className="mt-1 text-sm text-[var(--color-smoke)]">
            Policy documents shown at{" "}
            <Link href="/legal/terms" target="_blank" className="underline">
              /legal
            </Link>
            . Written in Markdown.
          </p>
        </div>
        <button
          onClick={() => setEditing("new")}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)] hover:opacity-90"
        >
          <IonIcon name="add-outline" size={16} />
          New document
        </button>
      </div>

      {error && <p className="mb-3 text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      {loading ? (
        <div className="text-sm text-[var(--color-smoke)]">Loading…</div>
      ) : docs.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--color-stone)] p-10 text-center text-sm text-[var(--color-smoke)]">
          No documents yet.
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-stone)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)]">
          {docs.map((doc) => (
            <div key={doc.id} className="flex items-center gap-3 px-4 py-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-warm-taupe)] text-[var(--color-graphite)]">
                <IonIcon name="document-text-outline" size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium text-[var(--color-ink)]">{doc.title}</span>
                  {!doc.published && (
                    <span className="rounded-full bg-[var(--color-warm-taupe)] px-2 py-0.5 text-[10px] font-medium uppercase text-[var(--color-smoke)]">
                      Draft
                    </span>
                  )}
                </div>
                <div className="truncate text-[12px] text-[var(--color-smoke)]">/legal/{doc.slug}</div>
              </div>
              <button onClick={() => togglePublished(doc)} title={doc.published ? "Unpublish" : "Publish"} className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ink)]">
                <IonIcon name={doc.published ? "eye-outline" : "eye-off-outline"} size={16} />
              </button>
              <Link href={`/legal/${doc.slug}`} target="_blank" title="View" className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ink)]">
                <IonIcon name="open-outline" size={15} />
              </Link>
              <button onClick={() => setEditing(doc.id)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--color-stone)] px-3 text-[12px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]">
                <IonIcon name="create-outline" size={14} />
                Edit
              </button>
              <button onClick={() => del(doc)} title="Delete" className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ember-orange)]">
                <IonIcon name="trash-outline" size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      {editing !== null && (
        <LegalEditor
          id={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            void reload();
          }}
        />
      )}
    </div>
  );
}

function LegalEditor({ id, onClose, onSaved }: { id: string | "new"; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [body, setBody] = useState("");
  const [published, setPublished] = useState(true);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (id === "new") return;
    adminGetLegal(id)
      .then((d) => {
        setTitle(d.title);
        setSlug(d.slug);
        setSlugTouched(true);
        setBody(d.body_md);
        setPublished(d.published);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [id]);

  const effectiveSlug = slugTouched ? slug : title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const text = await f.text();
    setBody(text);
    if (!title) setTitle(f.name.replace(/\.(md|markdown|txt)$/i, "").replace(/[-_]+/g, " "));
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await adminSaveLegal(
        { title, slug: effectiveSlug, body_md: body, published },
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
      <div className="flex items-center justify-between border-b border-[var(--color-stone)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[var(--color-warm-taupe)]">
            <IonIcon name="arrow-back-outline" size={18} />
          </button>
          <span className="font-display text-lg">{id === "new" ? "New document" : "Edit document"}</span>
        </div>
        <div className="flex items-center gap-2">
          <input ref={fileInput} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" className="hidden" onChange={onUpload} />
          <button onClick={() => fileInput.current?.click()} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--color-stone)] px-3.5 text-[13px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)]">
            <IonIcon name="cloud-upload-outline" size={15} />
            Upload .md
          </button>
          <button onClick={() => setPreview((p) => !p)} className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium ${preview ? "border-[var(--color-ink)] text-[var(--color-ink)]" : "border-[var(--color-stone)] text-[var(--color-graphite)]"}`}>
            <IonIcon name="eye-outline" size={15} />
            {preview ? "Editing" : "Preview"}
          </button>
          <button onClick={save} disabled={busy || !title.trim()} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)] disabled:opacity-50">
            <IonIcon name="save-outline" size={15} />
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      {error && <div className="border-b border-[var(--color-stone)] px-4 py-2 text-[13px] text-[var(--color-ember-orange)]">{error}</div>}

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl px-4 py-6">
          {preview ? (
            <article className="space-y-5">
              <h1 className="font-display text-4xl text-[var(--color-ink)]">{title || "Untitled"}</h1>
              <MarkdownProse md={body} />
            </article>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">Title</span>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Terms of Service" className="h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">Slug</span>
                  <input value={effectiveSlug} onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} placeholder="terms" className="h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 font-mono text-[12.5px] outline-none focus:border-[var(--color-ink)]" />
                </label>
              </div>
              <label className="flex items-center gap-2 text-[13px] text-[var(--color-graphite)]">
                <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
                Published (visible at /legal/{effectiveSlug || "…"})
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">
                  Body (Markdown — ## headings, - lists, [links](/href), **bold**)
                </span>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={22} className="w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-3 font-mono text-[13px] leading-relaxed outline-none focus:border-[var(--color-ink)]" />
              </label>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
