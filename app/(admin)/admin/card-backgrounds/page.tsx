"use client";

import { useEffect, useState } from "react";
import {
  adminAssetUrl,
  adminCreateCardBackground,
  adminDeleteCardBackground,
  adminGenerateCardBackgrounds,
  adminListCardBackgrounds,
  adminUpdateCardBackground,
  type AdminCardBackground,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";

export default function AdminCardBackgroundsPage() {
  const [backgrounds, setBackgrounds] = useState<AdminCardBackground[]>([]);
  const [title, setTitle] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [active, setActive] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [generateCount, setGenerateCount] = useState("8");
  const [generatePrefix, setGeneratePrefix] = useState("Abstract");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reload() {
    adminListCardBackgrounds()
      .then(setBackgrounds)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Choose an image file first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("title", title || file.name.replace(/\.[^.]+$/, ""));
      fd.set("sort_order", sortOrder || "0");
      fd.set("active", String(active));
      fd.set("image", file);
      await adminCreateCardBackground(fd);
      setTitle("");
      setSortOrder("0");
      setActive(true);
      setFile(null);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function generatePack() {
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("count", generateCount || "8");
      fd.set("title_prefix", generatePrefix || "Abstract");
      fd.set("active", "true");
      await adminGenerateCardBackgrounds(fd);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(bg: AdminCardBackground) {
    const fd = new FormData();
    fd.set("active", String(!bg.active));
    await adminUpdateCardBackground(bg.id, fd);
    reload();
  }

  async function updateSort(bg: AdminCardBackground, value: string) {
    const fd = new FormData();
    fd.set("sort_order", value || "0");
    await adminUpdateCardBackground(bg.id, fd);
    reload();
  }

  async function remove(bg: AdminCardBackground) {
    if (!confirm(`Delete card background "${bg.title}"?`)) return;
    await adminDeleteCardBackground(bg.id);
    reload();
  }

  return (
    <div>
      <div>
        <h1 className="font-display text-3xl">Card backgrounds</h1>
        <p className="mt-1 text-sm text-[var(--color-smoke)]">
          Upload artwork used on recent speech cards after generation.
        </p>
      </div>

      {error && <p className="mt-4 text-sm text-[var(--color-ember-orange)]">{error}</p>}

      <div className="mt-6 rounded-[20px] border border-[var(--color-stone)] bg-white p-4">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="text-sm font-medium">Generate abstract pack</h2>
            <p className="mt-1 max-w-2xl text-xs text-[var(--color-smoke)]">
              Creates blurred color-field backgrounds similar to the reference,
              with varied palettes for recent speech cards.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-[160px_100px_auto]">
            <label className="text-xs text-[var(--color-smoke)]">
              Title prefix
              <input
                value={generatePrefix}
                onChange={(e) => setGeneratePrefix(e.target.value)}
                className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
              />
            </label>
            <label className="text-xs text-[var(--color-smoke)]">
              Count
              <input
                type="number"
                min={1}
                max={24}
                value={generateCount}
                onChange={(e) => setGenerateCount(e.target.value)}
                className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
              />
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={generatePack}
              className="self-end rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-paper)] disabled:opacity-50"
            >
              Generate pack
            </button>
          </div>
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        className="mt-6 grid gap-3 rounded-[20px] border border-[var(--color-stone)] bg-white p-4 md:grid-cols-[1fr_120px_140px_auto]"
      >
        <label className="text-xs text-[var(--color-smoke)]">
          Title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
            placeholder="Warm studio"
          />
        </label>
        <label className="text-xs text-[var(--color-smoke)]">
          Sort
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 pt-5 text-xs text-[var(--color-smoke)]">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Active
        </label>
        <label className="text-xs text-[var(--color-smoke)] md:col-span-3">
          Image file
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.gif,image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="mt-1 block w-full text-sm"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="self-end rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-paper)] disabled:opacity-50"
        >
          {busy ? "Uploading..." : "Add background"}
        </button>
      </form>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {backgrounds.map((bg) => (
          <div
            key={bg.id}
            className="overflow-hidden rounded-[18px] border border-[var(--color-stone)] bg-white"
          >
            <div className="aspect-[16/9] bg-[var(--color-warm-taupe)]">
              <img
                src={adminAssetUrl(bg.image_url)}
                alt={bg.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{bg.title}</p>
                  <p className="mt-0.5 font-mono text-[10px] text-[var(--color-ash)]">
                    {bg.id.slice(0, 12)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleActive(bg)}
                  className={`rounded-full px-2.5 py-1 text-xs ${
                    bg.active
                      ? "bg-[rgba(27,175,122,0.10)] text-[#1baf7a]"
                      : "bg-[var(--color-warm-taupe)] text-[var(--color-smoke)]"
                  }`}
                >
                  {bg.active ? "Active" : "Inactive"}
                </button>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-[var(--color-smoke)]">
                  Sort
                  <input
                    type="number"
                    defaultValue={bg.sort_order}
                    onBlur={(e) => updateSort(bg, e.target.value)}
                    className="w-20 rounded border border-[var(--color-stone)] px-2 py-1 text-xs"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => remove(bg)}
                  className="text-xs text-[var(--color-smoke)] underline-offset-2 hover:underline"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
        {backgrounds.length === 0 && (
          <div className="rounded-[18px] border border-dashed border-[var(--color-stone)] p-6 text-sm text-[var(--color-smoke)]">
            No card backgrounds uploaded yet.
          </div>
        )}
      </div>
    </div>
  );
}
