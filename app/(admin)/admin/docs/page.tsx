"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IonIcon } from "@/components/IonIcon";
import { DocEditor } from "@/components/admin/DocEditor";
import { markdownToBlocks } from "@/lib/markdownToBlocks";
import {
  adminListDocs,
  adminDeleteDoc,
  adminSaveDoc,
  adminGetDoc,
  type AdminDocSummary,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

/** Admin → Docs: manage documentation articles (create, edit, publish, delete). */
export default function AdminDocsPage() {
  const [docs, setDocs] = useState<AdminDocSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [importInitial, setImportInitial] = useState<
    { title?: string; description?: string; blocks?: { type: string; [k: string]: unknown }[] } | undefined
  >(undefined);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

  const reload = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const d = await adminListDocs();
      setDocs(d.docs);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);
  useAdminAutoRefresh(() => {
    if (editing === null) void reload(true);
  });

  async function togglePublished(doc: AdminDocSummary) {
    // Full-fetch then save to preserve blocks.
    const full = await adminGetDoc(doc.id);
    await adminSaveDoc({ ...full, published: !full.published }, doc.id);
    await reload();
  }

  async function del(doc: AdminDocSummary) {
    if (!confirm(`Delete “${doc.title}”? This cannot be undone.`)) return;
    await adminDeleteDoc(doc.id);
    await reload();
  }

  async function onPickMarkdown(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file later
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = markdownToBlocks(text);
      const fallbackTitle = file.name.replace(/\.(md|markdown)$/i, "").replace(/[-_]+/g, " ");
      setImportInitial({
        title: parsed.title || fallbackTitle,
        description: parsed.description,
        blocks: parsed.blocks,
      });
      setEditing("new");
    } catch {
      setError("Couldn't read that file.");
    }
  }

  // Group for display.
  const groups = docs.reduce<Record<string, AdminDocSummary[]>>((acc, d) => {
    (acc[d.group] ??= []).push(d);
    return acc;
  }, {});

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-[var(--color-ink)]">Documentation</h1>
          <p className="mt-1 text-sm text-[var(--color-smoke)]">
            {docs.length} article{docs.length === 1 ? "" : "s"} · rendered live at{" "}
            <Link href="/docs" className="underline" target="_blank">
              /docs
            </Link>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInput}
            type="file"
            accept=".md,.markdown,text/markdown,text/plain"
            className="hidden"
            onChange={onPickMarkdown}
          />
          <button
            onClick={() => fileInput.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--color-stone)] px-4 text-[13px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
          >
            <IonIcon name="cloud-upload-outline" size={16} />
            Import Markdown
          </button>
          <button
            onClick={() => {
              setImportInitial(undefined);
              setEditing("new");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-4 text-[13px] font-medium text-[var(--color-paper)] hover:opacity-90"
          >
            <IonIcon name="add-outline" size={16} />
            New article
          </button>
        </div>
      </div>

      {error && <p className="mb-3 text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      {loading ? (
        <div className="text-sm text-[var(--color-smoke)]">Loading…</div>
      ) : docs.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--color-stone)] p-10 text-center">
          <IonIcon name="document-text-outline" size={26} className="text-[var(--color-ash)]" />
          <p className="mt-2 text-sm text-[var(--color-smoke)]">No articles yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groups).map(([group, items]) => (
            <div key={group}>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-ash)]">
                {group}
              </div>
              <div className="divide-y divide-[var(--color-stone)] overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)]">
                {items.map((doc) => (
                  <div key={doc.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-warm-taupe)] text-[var(--color-graphite)]">
                      <IonIcon name={doc.icon || "document-text-outline"} size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-[var(--color-ink)]">
                          {doc.title}
                        </span>
                        {!doc.published && (
                          <span className="rounded-full bg-[var(--color-warm-taupe)] px-2 py-0.5 text-[10px] font-medium uppercase text-[var(--color-smoke)]">
                            Draft
                          </span>
                        )}
                      </div>
                      <div className="truncate text-[12px] text-[var(--color-smoke)]">
                        /{doc.slug} · {doc.block_count} block{doc.block_count === 1 ? "" : "s"}
                      </div>
                    </div>
                    <button
                      onClick={() => togglePublished(doc)}
                      title={doc.published ? "Unpublish" : "Publish"}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
                    >
                      <IonIcon name={doc.published ? "eye-outline" : "eye-off-outline"} size={16} />
                    </button>
                    <Link
                      href={`/docs/${doc.slug}`}
                      target="_blank"
                      title="View"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
                    >
                      <IonIcon name="open-outline" size={15} />
                    </Link>
                    <button
                      onClick={() => setEditing(doc.id)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--color-stone)] px-3 text-[12px] font-medium text-[var(--color-graphite)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
                    >
                      <IonIcon name="create-outline" size={14} />
                      Edit
                    </button>
                    <button
                      onClick={() => del(doc)}
                      title="Delete"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:text-[var(--color-ember-orange)]"
                    >
                      <IonIcon name="trash-outline" size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {editing !== null && (
        <DocEditor
          id={editing}
          initial={editing === "new" ? importInitial : undefined}
          onClose={() => {
            setEditing(null);
            setImportInitial(undefined);
          }}
          onSaved={() => {
            setEditing(null);
            setImportInitial(undefined);
            void reload();
          }}
        />
      )}
    </div>
  );
}
