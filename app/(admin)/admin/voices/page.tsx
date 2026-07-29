"use client";

import { useEffect, useMemo, useState } from "react";
import {
  adminCreateVoice,
  adminDeleteVoice,
  adminListVoiceFolders,
  adminListVoices,
  adminUpdateVoice,
  type AdminVoiceFolderCandidate,
  type AdminVoice,
} from "@/lib/admin-api";
import { VoiceAvatar } from "@/components/VoiceAvatar";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";
import { VOICE_ICON_TREE } from "@/lib/voice-icons";

const emptyForm = {
  name: "",
  voice_id: "",
  media_folder: "",
  description: "",
  voice_type: "",
  gender: "Female",
  accent: "Neutral",
  language: "en",
  tags: "",
  ref_text: "",
  sort_order: "0",
  published: true,
  trending: false,
  verified: true,
  avatar_icon: "sonara-orb",
  avatar_palette: ["#0447ff", "#ff4704"],
  generate_avatar: true,
};

export default function AdminVoicesPage() {
  const [voices, setVoices] = useState<AdminVoice[]>([]);
  const [voiceFolders, setVoiceFolders] = useState<AdminVoiceFolderCandidate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminVoice | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [folderSearch, setFolderSearch] = useState("");
  const [refFile, setRefFile] = useState<File | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);

  function reload() {
    adminListVoices()
      .then(setVoices)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
    adminListVoiceFolders()
      .then(setVoiceFolders)
      .catch(() => setVoiceFolders([]));
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm });
    setFolderSearch("");
    setRefFile(null);
    setPreviewFile(null);
    setShowForm(true);
  }

  function openEdit(v: AdminVoice) {
    setEditing(v);
    setForm({
      name: v.name,
      voice_id: v.id,
      media_folder: "",
      description: v.description,
      voice_type: v.voice_type || "",
      gender: v.gender,
      accent: v.accent,
      language: v.language,
      tags: (v.tags || []).join(", "),
      ref_text: v.ref_text || "",
      sort_order: String(v.sort_order ?? 0),
      published: v.published,
      trending: v.trending,
      verified: v.verified,
      avatar_icon: v.avatar_icon || "sonara-orb",
      avatar_palette: v.avatar_palette || ["#0447ff", "#ff4704"],
      generate_avatar: false,
    });
    setRefFile(null);
    setPreviewFile(null);
    setFolderSearch("");
    setShowForm(true);
  }

  const filteredVoiceFolders = useMemo(() => {
    const query = folderSearch.trim().toLowerCase();
    if (!query) return voiceFolders;
    return voiceFolders.filter((folder) =>
      [
        folder.name,
        folder.folder,
        folder.voice_id,
        folder.voice_type,
        folder.accent,
        folder.language,
        folder.tags.join(" "),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [folderSearch, voiceFolders]);

  function selectVoiceFolder(candidate: AdminVoiceFolderCandidate) {
    setForm({
      ...form,
      name: candidate.name,
      voice_id: candidate.voice_id,
      media_folder: candidate.folder,
      description: candidate.description,
      voice_type: candidate.voice_type,
      gender: candidate.gender || form.gender,
      accent: candidate.accent || form.accent,
      language: candidate.language || form.language,
      tags: candidate.tags.join(", "),
      ref_text: candidate.ref_text || form.ref_text,
    });
    setFolderSearch(candidate.name);
    setRefFile(null);
    setPreviewFile(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("name", form.name);
      if (!editing && form.voice_id) fd.set("voice_id", form.voice_id);
      if (!editing && form.media_folder) fd.set("media_folder", form.media_folder);
      fd.set("description", form.description);
      fd.set("voice_type", form.voice_type);
      fd.set("gender", form.gender);
      fd.set("accent", form.accent);
      fd.set("language", form.language);
      fd.set(
        "tags",
        JSON.stringify(
          form.tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean)
        )
      );
      fd.set("ref_text", form.ref_text);
      fd.set("sort_order", form.sort_order);
      fd.set("published", String(form.published));
      fd.set("trending", String(form.trending));
      fd.set("verified", String(form.verified));
      fd.set("avatar_icon", form.avatar_icon);
      fd.set("avatar_palette", JSON.stringify(form.avatar_palette));
      fd.set("generate_avatar", String(form.generate_avatar));
      if (refFile) fd.set("ref_audio", refFile);
      if (previewFile) fd.set("preview_audio", previewFile);

      if (editing) await adminUpdateVoice(editing.id, fd);
      else await adminCreateVoice(fd);
      setShowForm(false);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id: string) {
    if (!confirm(`Delete voice “${id}”?`)) return;
    setBusy(true);
    try {
      await adminDeleteVoice(id);
      reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Voices</h1>
          <p className="mt-1 text-sm text-[var(--color-smoke)]">
            Upload ref WAV + preview, edit metadata, publish.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-paper)]"
        >
          Add voice
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-xl border border-[rgba(255,71,4,0.25)] bg-[rgba(255,71,4,0.08)] px-3 py-2 text-sm text-[var(--color-ember-orange)]">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={onSubmit}
          className="mt-6 space-y-3 rounded-[20px] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-5"
        >
          <h2 className="text-sm font-medium">
            {editing ? `Edit ${editing.id}` : "New voice"}
          </h2>
          {!editing && (
            <div className="rounded-xl border border-[var(--color-stone)] bg-white p-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h3 className="text-xs font-medium text-[var(--color-ink)]">
                    Import from sonara-voice folder
                  </h3>
                  <p className="mt-1 text-xs text-[var(--color-smoke)]">
                    Drop a voice folder into Sonara_Backend/sonara-voice, then
                    search and select it here.
                  </p>
                </div>
                {form.media_folder && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm({ ...form, media_folder: "" });
                      setFolderSearch("");
                    }}
                    className="rounded-full border border-[var(--color-stone)] px-3 py-1.5 text-xs"
                  >
                    Clear folder
                  </button>
                )}
              </div>
              <input
                value={folderSearch}
                onChange={(e) => setFolderSearch(e.target.value)}
                className="mt-3 w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm"
                placeholder="Search folders, voices, or IDs..."
              />
              <div className="mt-3 grid max-h-64 gap-2 overflow-auto sm:grid-cols-2">
                {filteredVoiceFolders.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[var(--color-stone)] px-3 py-4 text-xs text-[var(--color-smoke)]">
                    No voice folders found.
                  </div>
                ) : (
                  filteredVoiceFolders.map((candidate) => {
                    const selected = form.media_folder === candidate.folder;
                    return (
                      <button
                        key={candidate.folder}
                        type="button"
                        disabled={candidate.already_imported}
                        onClick={() => selectVoiceFolder(candidate)}
                        className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${
                          selected
                            ? "border-[var(--color-ink)] bg-[var(--color-cream)]"
                            : "border-[var(--color-stone)] hover:bg-[var(--color-cream)]"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[var(--color-ink)]">
                            {candidate.name}
                          </div>
                          <div className="mt-0.5 truncate font-mono text-[11px] text-[var(--color-smoke)]">
                            {candidate.folder} / {candidate.voice_id}
                          </div>
                          <div className="mt-1 truncate text-[11px] text-[var(--color-smoke)]">
                            {[candidate.voice_type, candidate.accent, candidate.language]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] text-[var(--color-ash)]">
                            <span>{candidate.ref_audio_path ? "ref" : "no ref"}</span>
                            <span>
                              {candidate.preview_audio_path ? "preview" : "no preview"}
                            </span>
                            <span>{candidate.file_count} files</span>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full border border-[var(--color-stone)] px-2 py-0.5 text-[10px] text-[var(--color-smoke)]">
                          {candidate.already_imported
                            ? "Imported"
                            : selected
                            ? "Selected"
                            : "Use"}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm"
              />
            </Field>
            {!editing && (
              <Field label="ID (optional)">
                <input
                  value={form.voice_id}
                  onChange={(e) =>
                    setForm({ ...form, voice_id: e.target.value })
                  }
                  className="w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 font-mono text-xs"
                  placeholder="auto from name"
                />
              </Field>
            )}
            <Field label="Voice type">
              <input
                value={form.voice_type}
                onChange={(e) =>
                  setForm({ ...form, voice_type: e.target.value })
                }
                className="w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm"
                placeholder="Soft, quiet, deep, happy..."
              />
            </Field>
            <Field label="Gender">
              <input
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="Accent">
              <input
                value={form.accent}
                onChange={(e) => setForm({ ...form, accent: e.target.value })}
                className="w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="Language">
              <input
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
                className="w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm"
              />
            </Field>
            <Field label="Sort order">
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) =>
                  setForm({ ...form, sort_order: e.target.value })
                }
                className="w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm"
              />
            </Field>
          </div>
          <Field label="Description">
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className="min-h-[72px] w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm"
            />
          </Field>
          <Field label="Tags (comma-separated)">
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className="w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 text-sm"
            />
          </Field>
          <div className="rounded-xl border border-[var(--color-stone)] bg-white p-3">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-medium text-[var(--color-ink)]">
                  Voice icon
                </h3>
                <p className="mt-1 text-xs text-[var(--color-smoke)]">
                  Pick an icon preset for library cards and the Studio selector.
                </p>
              </div>
              <VoiceAvatar
                name={form.name || "Voice"}
                icon={form.avatar_icon}
                palette={form.avatar_palette}
                imageUrl={!form.generate_avatar ? editing?.avatar_image_url : undefined}
                verified={form.verified}
                size="lg"
              />
            </div>
            <label className="mb-3 flex items-center gap-2 text-xs text-[var(--color-smoke)]">
              <input
                type="checkbox"
                checked={form.generate_avatar}
                onChange={(e) =>
                  setForm({ ...form, generate_avatar: e.target.checked })
                }
              />
              {editing
                ? "Regenerate avatar image on save"
                : "Generate avatar image on save"}
            </label>
            <div className="space-y-3">
              {VOICE_ICON_TREE.map((group) => (
                <div key={group.group}>
                  <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wide text-[var(--color-ash)]">
                    {group.group}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {group.icons.map((icon) => {
                      const selected = form.avatar_icon === icon.id;
                      return (
                        <button
                          key={icon.id}
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              avatar_icon: icon.id,
                              avatar_palette: icon.palette,
                            })
                          }
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors ${
                            selected
                              ? "border-[var(--color-ink)] bg-[var(--color-cream)]"
                              : "border-[var(--color-stone)] hover:bg-[var(--color-cream)]"
                          }`}
                        >
                          <VoiceAvatar
                            name={icon.label}
                            icon={icon.id}
                            palette={icon.palette}
                            verified={selected && form.verified}
                            size="sm"
                          />
                          <span className="min-w-0 flex-1 truncate text-xs font-medium text-[var(--color-ink)]">
                            {icon.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <Field label="Reference transcript">
            <textarea
              value={form.ref_text}
              onChange={(e) => setForm({ ...form, ref_text: e.target.value })}
              className="min-h-[88px] w-full rounded border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 py-2 font-mono text-xs"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Ref audio (wav)">
              <input
                type="file"
                accept=".wav,.mp3,.flac,.ogg"
                onChange={(e) => setRefFile(e.target.files?.[0] || null)}
              />
            </Field>
            <Field label="Preview audio (mp3)">
              <input
                type="file"
                accept=".mp3,.wav,.ogg"
                onChange={(e) => setPreviewFile(e.target.files?.[0] || null)}
              />
            </Field>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) =>
                  setForm({ ...form, published: e.target.checked })
                }
              />
              Published
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.trending}
                onChange={(e) =>
                  setForm({ ...form, trending: e.target.checked })
                }
              />
              Trending
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.verified}
                onChange={(e) =>
                  setForm({ ...form, verified: e.target.checked })
                }
              />
              Verified
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-paper)] disabled:opacity-50"
            >
              {busy ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-full border border-[var(--color-stone)] px-4 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 overflow-x-auto rounded-[20px] border border-[var(--color-stone)]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-[var(--color-warm-taupe)] text-xs uppercase tracking-wide text-[var(--color-ash)]">
            <tr>
              <th className="px-3 py-2 font-medium">Icon</th>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">ID</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Media</th>
              <th className="px-3 py-2 font-medium">Usage</th>
              <th className="px-3 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {voices.map((v) => (
              <tr key={v.id} className="border-t border-[var(--color-stone)]">
                <td className="px-3 py-2.5">
                  <VoiceAvatar
                    name={v.name}
                    icon={v.avatar_icon}
                    palette={v.avatar_palette}
                    imageUrl={v.avatar_image_url}
                    verified={v.verified}
                    size="sm"
                  />
                </td>
                <td className="px-3 py-2.5">
                  <div className="font-medium">{v.name}</div>
                  {v.voice_type && (
                    <div className="text-xs text-[var(--color-smoke)]">
                      {v.voice_type}
                    </div>
                  )}
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-[var(--color-smoke)]">
                  {v.id}
                </td>
                <td className="px-3 py-2.5 text-xs">
                  {v.published ? "published" : "draft"}
                  {v.trending ? " · trending" : ""}
                </td>
                <td className="px-3 py-2.5 text-xs text-[var(--color-ash)]">
                  {v.ref_audio_path ? "ref" : "no ref"}
                  {v.preview_audio_path ? " · preview" : ""}
                </td>
                <td className="px-3 py-2.5 text-xs text-[var(--color-smoke)]">
                  <div className="font-medium text-[var(--color-ink)]">
                    {v.usage.usage_count.toLocaleString()} uses
                  </div>
                  <div>{v.usage.usage_30d.toLocaleString()} in 30d</div>
                  <div>{v.usage.usage_tokens.toLocaleString()} tokens</div>
                  {v.usage.last_used_at && (
                    <div>last {v.usage.last_used_at.slice(0, 10)}</div>
                  )}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    className="mr-3 text-xs font-medium underline-offset-2 hover:underline"
                    onClick={() => openEdit(v)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="text-xs text-[var(--color-smoke)] underline-offset-2 hover:underline"
                    onClick={() => onDelete(v.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-xs text-[var(--color-smoke)]">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  );
}
