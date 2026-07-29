"use client";

import { useEffect, useState } from "react";
import {
  adminDeleteCollection,
  adminListCollections,
  adminSaveCollection,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

export default function AdminCollectionsPage() {
  const [rows, setRows] = useState<
    Array<{
      id: string;
      title: string;
      description: string;
      glyph: string;
      sort_order: number;
      published: boolean;
      voice_ids: string[];
      accent: string[];
    }>
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    glyph: "✦",
    voice_ids: "",
    published: true,
    sort_order: 0,
  });

  function reload() {
    adminListCollections()
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminSaveCollection(
        {
          title: form.title,
          description: form.description,
          glyph: form.glyph,
          published: form.published,
          sort_order: form.sort_order,
          accent: ["#ebe8e4", "#f5f3f1"],
          voice_ids: form.voice_ids
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        },
        editId || undefined
      );
      setEditId(null);
      setForm({
        title: "",
        description: "",
        glyph: "✦",
        voice_ids: "",
        published: true,
        sort_order: 0,
      });
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl">Collections</h1>
      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      <form
        onSubmit={save}
        className="mt-6 space-y-2 rounded-[20px] border border-[var(--color-stone)] p-4"
      >
        <input
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <textarea
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <input
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="Glyph"
          value={form.glyph}
          onChange={(e) => setForm({ ...form, glyph: e.target.value })}
        />
        <input
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="voice ids, comma-separated"
          value={form.voice_ids}
          onChange={(e) => setForm({ ...form, voice_ids: e.target.value })}
        />
        <button
          type="submit"
          className="rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm text-[var(--color-paper)]"
        >
          {editId ? "Update" : "Create"}
        </button>
      </form>
      <ul className="mt-6 divide-y divide-[var(--color-stone)] rounded-[20px] border border-[var(--color-stone)]">
        {rows.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
          >
            <div>
              <p className="font-medium">
                {r.glyph} {r.title}
              </p>
              <p className="text-xs text-[var(--color-ash)]">
                {r.voice_ids.join(", ")}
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
                    description: r.description,
                    glyph: r.glyph,
                    voice_ids: r.voice_ids.join(", "),
                    published: r.published,
                    sort_order: r.sort_order,
                  });
                }}
              >
                Edit
              </button>
              <button
                type="button"
                className="text-xs"
                onClick={async () => {
                  if (!confirm("Delete?")) return;
                  await adminDeleteCollection(r.id);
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
