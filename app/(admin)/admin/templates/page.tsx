"use client";

import { useEffect, useState } from "react";
import {
  adminDeleteTemplate,
  adminGenerateTemplateImage,
  adminAssetUrl,
  adminListVoices,
  adminListTemplates,
  adminSaveTemplate,
  adminUploadTemplateImage,
  type AdminTemplate,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

const EMPTY_FORM = {
  title: "",
  id: "",
  blurb: "",
  icon: "mic-outline",
  from_color: "#0447ff",
  to_color: "#7c3aed",
  voice_id: "",
  script: "",
  sort_order: 0,
  published: true,
};

function templateIdFromTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 63);
}

export default function AdminTemplatesPage() {
  const [rows, setRows] = useState<AdminTemplate[]>([]);
  const [voices, setVoices] = useState<Array<{ id: string; name: string }>>([]);
  const [error, setError] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageBusy, setImageBusy] = useState(false);

  function reload() {
    Promise.all([adminListTemplates(), adminListVoices()])
      .then(([templates, voiceRows]) => {
        setRows(templates);
        setVoices(voiceRows.map((voice) => ({ id: voice.id, name: voice.name })));
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Failed to load templates")
      );
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const body = {
      id: form.id || undefined,
      title: form.title,
      blurb: form.blurb,
      icon: form.icon,
      from_color: form.from_color,
      to_color: form.to_color,
      voice_id: form.voice_id || null,
      script: form.script,
      sort_order: Number(form.sort_order) || 0,
      published: form.published,
    };
    try {
      const saved = (await adminSaveTemplate(body, editId || undefined)) as {
        id?: string;
      } | null;
      const templateId = editId || saved?.id || form.id;
      if (imageFile && templateId) {
        await adminUploadTemplateImage(templateId, imageFile);
      }
      setEditId(null);
      setForm({ ...EMPTY_FORM });
      setImageFile(null);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    }
  }

  function resetForm() {
    setEditId(null);
    setForm({ ...EMPTY_FORM });
    setImageFile(null);
  }

  function edit(row: AdminTemplate) {
    setEditId(row.id);
    setForm({
      title: row.title,
      id: row.id,
      blurb: row.blurb,
      icon: row.icon,
      from_color: row.from_color,
      to_color: row.to_color,
      voice_id: row.voice_id || "",
      script: row.script,
      sort_order: row.sort_order,
      published: row.published,
    });
    setImageFile(null);
  }

  async function generateImage() {
    if (!editId) return;
    setImageBusy(true);
    setError(null);
    try {
      await adminGenerateTemplateImage(editId);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image generation failed");
    } finally {
      setImageBusy(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Templates</h1>
          <p className="mt-1 text-sm text-[var(--color-smoke)]">
            Configure the script starter cards shown in Studio.
          </p>
        </div>
        {editId && (
          <button
            type="button"
            onClick={resetForm}
            className="rounded-full border border-[var(--color-stone)] px-4 py-2 text-sm"
          >
            New template
          </button>
        )}
      </div>

      {error && <p className="mt-3 text-sm text-[var(--color-ember-orange)]">{error}</p>}

      <form
        onSubmit={save}
        className="mt-6 grid gap-3 rounded-[20px] border border-[var(--color-stone)] p-4 lg:grid-cols-2"
      >
        <label className="text-xs font-medium text-[var(--color-smoke)]">
          Title
          <input
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm text-[var(--color-ink)]"
            value={form.title}
            onChange={(e) => {
              const title = e.target.value;
              setForm({
                ...form,
                title,
                id: editId ? form.id : templateIdFromTitle(title),
              });
            }}
            required
          />
        </label>
        <label className="text-xs font-medium text-[var(--color-smoke)]">
          ID
          <input
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm text-[var(--color-ink)] disabled:bg-[var(--color-cream)]"
            value={form.id}
            disabled={Boolean(editId)}
            placeholder="generated from title"
            onChange={(e) => setForm({ ...form, id: e.target.value })}
          />
        </label>
        <label className="lg:col-span-2 text-xs font-medium text-[var(--color-smoke)]">
          Blurb
          <input
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm text-[var(--color-ink)]"
            value={form.blurb}
            onChange={(e) => setForm({ ...form, blurb: e.target.value })}
          />
        </label>
        <label className="text-xs font-medium text-[var(--color-smoke)]">
          Ion icon name
          <input
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm text-[var(--color-ink)]"
            value={form.icon}
            onChange={(e) => setForm({ ...form, icon: e.target.value })}
            placeholder="mic-outline"
          />
        </label>
        <label className="text-xs font-medium text-[var(--color-smoke)]">
          Sort order
          <input
            type="number"
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm text-[var(--color-ink)]"
            value={form.sort_order}
            onChange={(e) =>
              setForm({ ...form, sort_order: Number(e.target.value) })
            }
          />
        </label>
        <label className="lg:col-span-2 text-xs font-medium text-[var(--color-smoke)]">
          Recommended voice
          <select
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm text-[var(--color-ink)]"
            value={form.voice_id}
            onChange={(e) => setForm({ ...form, voice_id: e.target.value })}
          >
            <option value="">No voice preference</option>
            {voices.map((voice) => (
              <option key={voice.id} value={voice.id}>
                {voice.name} ({voice.id})
              </option>
            ))}
          </select>
        </label>
        <label className="lg:col-span-2 text-xs font-medium text-[var(--color-smoke)]">
          Script
          <textarea
            rows={7}
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm text-[var(--color-ink)]"
            value={form.script}
            onChange={(e) => setForm({ ...form, script: e.target.value })}
          />
        </label>
        <div className="lg:col-span-2 grid gap-3 rounded-xl border border-[var(--color-stone)] p-3 md:grid-cols-[1fr_auto] md:items-end">
          <label className="text-xs font-medium text-[var(--color-smoke)]">
            Card image
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm text-[var(--color-ink)]"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
            />
            <span className="mt-1 block text-[11px] font-normal text-[var(--color-ash)]">
              Upload an image, or save then generate simple abstract art.
            </span>
          </label>
          <button
            type="button"
            disabled={!editId || imageBusy}
            onClick={generateImage}
            className="rounded-full border border-[var(--color-stone)] px-4 py-2 text-sm disabled:opacity-50"
          >
            {imageBusy ? "Generating..." : "Generate image"}
          </button>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.published}
            onChange={(e) => setForm({ ...form, published: e.target.checked })}
          />
          Published
        </label>
        <div className="flex justify-end">
          {editId && (
            <button
              type="button"
              onClick={resetForm}
              className="mr-2 rounded-full border border-[var(--color-stone)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm text-[var(--color-paper)]"
          >
            {editId ? "Update template" : "Create template"}
          </button>
        </div>
      </form>

      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.id}
            className="overflow-hidden rounded-[20px] border border-[var(--color-stone)] bg-white"
          >
            <div
              className="relative flex h-24 items-center overflow-hidden px-4 text-white"
              style={{
                background: row.image_url
                  ? undefined
                  : "var(--color-ink)",
              }}
            >
              {row.image_url && (
                <img
                  src={adminAssetUrl(row.image_url)}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-black/15" />
              <div>
                <p className="relative text-sm font-semibold">{row.title}</p>
                <p className="relative text-xs opacity-85">{row.icon}</p>
              </div>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{row.blurb || row.id}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--color-smoke)]">
                    {row.script}
                  </p>
                  <p className="mt-2 text-xs text-[var(--color-ash)]">
                    order {row.sort_order} - {row.published ? "published" : "draft"}
                    {row.voice_id ? ` - voice ${row.voice_id}` : ""}
                  </p>
                </div>
                <div className="flex gap-3 text-xs">
                  <button type="button" className="underline" onClick={() => edit(row)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-[var(--color-smoke)]"
                    onClick={async () => {
                      if (!confirm("Delete template?")) return;
                      await adminDeleteTemplate(row.id);
                      reload();
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
