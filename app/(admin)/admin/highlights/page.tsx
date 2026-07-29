"use client";

import { useEffect, useState } from "react";
import {
  adminDeleteHighlight,
  adminListHighlights,
  adminSaveHighlight,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

export default function AdminHighlightsPage() {
  const [rows, setRows] = useState<
    Array<{
      id: string;
      type: string;
      target_id: string | null;
      title: string;
      body: string;
      sort_order: number;
      active: boolean;
    }>
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    type: "featured_voice",
    target_id: "",
    title: "",
    body: "",
    sort_order: 0,
    active: true,
  });

  function reload() {
    adminListHighlights()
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
      await adminSaveHighlight(
        {
          type: form.type,
          target_id: form.target_id || null,
          title: form.title,
          body: form.body,
          sort_order: form.sort_order,
          active: form.active,
        },
        editId || undefined
      );
      setEditId(null);
      setForm({
        type: "featured_voice",
        target_id: "",
        title: "",
        body: "",
        sort_order: 0,
        active: true,
      });
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl">Highlights</h1>
      <p className="mt-1 text-sm text-[var(--color-smoke)]">
        Featured voices and banners for the library homepage.
      </p>
      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      <form
        onSubmit={save}
        className="mt-6 space-y-2 rounded-[20px] border border-[var(--color-stone)] p-4"
      >
        <select
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
        >
          <option value="featured_voice">featured_voice</option>
          <option value="banner">banner</option>
          <option value="collection">collection</option>
        </select>
        <input
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="Target id (voice/collection)"
          value={form.target_id}
          onChange={(e) => setForm({ ...form, target_id: e.target.value })}
        />
        <input
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <textarea
          className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          placeholder="Body"
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
        />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
          />
          Active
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
          <li
            key={r.id}
            className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
          >
            <div>
              <p className="font-medium">{r.title || r.id}</p>
              <p className="text-xs text-[var(--color-ash)]">
                {r.type} → {r.target_id} · {r.active ? "active" : "off"}
              </p>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                className="text-xs underline"
                onClick={() => {
                  setEditId(r.id);
                  setForm({
                    type: r.type,
                    target_id: r.target_id || "",
                    title: r.title,
                    body: r.body,
                    sort_order: r.sort_order,
                    active: r.active,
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
                  await adminDeleteHighlight(r.id);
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
