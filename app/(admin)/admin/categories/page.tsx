"use client";

import { useEffect, useState } from "react";
import {
  adminDeleteCategory,
  adminListCategories,
  adminListVoices,
  adminSaveCategory,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

export default function AdminCategoriesPage() {
  const [rows, setRows] = useState<
    Array<{
      id: string;
      slug: string;
      title: string;
      description: string;
      sort_order: number;
      published: boolean;
      voice_ids: string[];
    }>
  >([]);
  const [voiceIds, setVoiceIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    slug: "",
    description: "",
    sort_order: 0,
    published: true,
    voice_ids: "" as string,
  });

  function reload() {
    Promise.all([adminListCategories(), adminListVoices()])
      .then(([cats, voices]) => {
        setRows(cats);
        setVoiceIds(voices.map((v) => v.id));
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const body = {
      title: form.title,
      slug: form.slug || form.title.toLowerCase().replace(/\s+/g, "-"),
      description: form.description,
      sort_order: form.sort_order,
      published: form.published,
      voice_ids: form.voice_ids
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };
    try {
      await adminSaveCategory(body, editId || undefined);
      setEditId(null);
      setForm({
        title: "",
        slug: "",
        description: "",
        sort_order: 0,
        published: true,
        voice_ids: "",
      });
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl">Categories</h1>
      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      <form onSubmit={save} className="mt-6 space-y-2 rounded-[20px] border border-[var(--color-stone)] p-4">
        <p className="text-xs text-[var(--color-ash)]">
          Voice IDs: {voiceIds.join(", ") || "none"}
        </p>
        <input
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <input
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="Slug"
          value={form.slug}
          onChange={(e) => setForm({ ...form, slug: e.target.value })}
        />
        <textarea
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <input
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="voice ids, comma-separated"
          value={form.voice_ids}
          onChange={(e) => setForm({ ...form, voice_ids: e.target.value })}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.published}
            onChange={(e) => setForm({ ...form, published: e.target.checked })}
          />
          Published
        </label>
        <button
          type="submit"
          className="rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm text-[var(--color-paper)]"
        >
          {editId ? "Update" : "Create"}
        </button>
      </form>
      <ul className="mt-6 divide-y divide-[var(--color-stone)] rounded-[20px] border border-[var(--color-stone)]">
        {rows.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <p className="font-medium">{r.title}</p>
              <p className="font-mono text-xs text-[var(--color-ash)]">
                {r.id} · {r.voice_ids.length} voices
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                className="text-xs underline"
                onClick={() => {
                  setEditId(r.id);
                  setForm({
                    title: r.title,
                    slug: r.slug,
                    description: r.description,
                    sort_order: r.sort_order,
                    published: r.published,
                    voice_ids: r.voice_ids.join(", "),
                  });
                }}
              >
                Edit
              </button>
              <button
                type="button"
                className="text-xs text-[var(--color-smoke)]"
                onClick={async () => {
                  if (!confirm("Delete?")) return;
                  await adminDeleteCategory(r.id);
                  reload();
                }}
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
