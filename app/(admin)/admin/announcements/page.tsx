"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  adminAssetUrl,
  adminCreateAnnouncement,
  adminListAnnouncements,
  type AdminAnnouncement,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";
import { IonIcon } from "@/components/IonIcon";

const CATEGORY_OPTIONS = [
  "general",
  "product",
  "maintenance",
  "billing",
  "voice",
  "api",
  "promo",
  "system",
];
const AUDIENCE_OPTIONS = [
  { value: "all", label: "All known users" },
  { value: "user", label: "Specific user" },
  { value: "workspace", label: "Workspace" },
  { value: "admin", label: "Admin" },
];
const QUICK_DESTINATIONS = [
  "/studio",
  "/voices",
  "/text-to-speech",
  "/account/billing",
  "/account/api-keys",
  "/docs",
  "/pricing",
];
const PALETTES = [
  ["#140809", "#d23612", "#ff8a2a", "#08213f", "#00a6ff"],
  ["#160b22", "#5f3fb7", "#c98bd6", "#f28b72", "#ffd0a6"],
  ["#06191c", "#00d1c7", "#2d78ff", "#371348", "#bd4d83"],
  ["#100b05", "#bf6a12", "#ffd166", "#071b35", "#064fae"],
  ["#17080f", "#cc174e", "#ff6d8f", "#052d32", "#00a896"],
  ["#07100b", "#78d64b", "#d7ff73", "#06132e", "#2f69ff"],
];

function dateLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function paletteBackground(index: number) {
  const colors = PALETTES[index % PALETTES.length];
  return `radial-gradient(circle at 18% 20%, ${colors[2]} 0, transparent 30%), radial-gradient(circle at 74% 30%, ${colors[4]} 0, transparent 32%), linear-gradient(135deg, ${colors[0]}, ${colors[1]} 48%, ${colors[3]})`;
}

export default function AdminAnnouncementsPage() {
  const [items, setItems] = useState<AdminAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("product");
  const [audience, setAudience] = useState("all");
  const [targetUserId, setTargetUserId] = useState("");
  const [targetEmail, setTargetEmail] = useState("");
  const [targetWorkspaceId, setTargetWorkspaceId] = useState("");
  const [actionUrl, setActionUrl] = useState("/studio");
  const [overlayText, setOverlayText] = useState("");
  const [generateBackground, setGenerateBackground] = useState(true);
  const [palette, setPalette] = useState(0);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    adminListAnnouncements()
      .then((data) => {
        setItems(data.announcements);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useAdminAutoRefresh(() => load(true));

  const previewImage = useMemo(
    () => (imageFile ? URL.createObjectURL(imageFile) : ""),
    [imageFile]
  );

  useEffect(() => {
    return () => {
      if (previewImage) URL.revokeObjectURL(previewImage);
    };
  }, [previewImage]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const form = new FormData();
      form.set("title", title);
      form.set("body", body);
      form.set("category", category);
      form.set("audience", audience);
      form.set("target_user_id", targetUserId.trim());
      form.set("target_email", targetEmail.trim());
      form.set("target_workspace_id", targetWorkspaceId.trim());
      form.set("action_url", actionUrl.trim());
      form.set("overlay_text", overlayText.trim());
      form.set("generate_background", String(generateBackground && !imageFile));
      form.set("palette", String(palette));
      if (imageFile) form.set("image", imageFile);
      const created = await adminCreateAnnouncement(form);
      setItems((prev) => [created, ...prev]);
      setTitle("");
      setBody("");
      setOverlayText("");
      setImageFile(null);
      setNotice(`Announcement sent to ${created.delivered_count} recipient${created.delivered_count === 1 ? "" : "s"}.`);
      window.setTimeout(() => setNotice(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Announcements</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--color-smoke)]">
            Send branded in-app announcements with optional art, overlay text, and a clickable destination.
          </p>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      {notice && <p className="mt-4 text-sm text-[#1baf7a]">{notice}</p>}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
          <h2 className="text-sm font-semibold">Create announcement</h2>
          <form onSubmit={submit} className="mt-4 grid gap-4">
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Category">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="field">
                  {CATEGORY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Audience">
                <select value={audience} onChange={(e) => setAudience(e.target.value)} className="field">
                  {AUDIENCE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            {audience !== "all" && (
              <div className="grid gap-3 rounded-[16px] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-3 md:grid-cols-2">
                {(audience === "user" || audience === "admin") && (
                  <>
                    <Field label="Target user id">
                      <input value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} className="field" placeholder="Appwrite user id" />
                    </Field>
                    <Field label="Target email">
                      <input value={targetEmail} onChange={(e) => setTargetEmail(e.target.value)} className="field" placeholder="Known local email" />
                    </Field>
                  </>
                )}
                {audience === "workspace" && (
                  <Field label="Workspace id">
                    <input value={targetWorkspaceId} onChange={(e) => setTargetWorkspaceId(e.target.value)} className="field" placeholder="Workspace id" />
                  </Field>
                )}
              </div>
            )}

            <Field label="Title">
              <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={160} className="field" placeholder="Introducing faster voice previews" />
            </Field>
            <Field label="Message">
              <textarea value={body} onChange={(e) => setBody(e.target.value)} required minLength={8} rows={5} className="field min-h-32 py-2" placeholder="Write the announcement users should read." />
            </Field>
            <div className="grid gap-3 md:grid-cols-[1fr_auto]">
              <Field label="Click destination">
                <input value={actionUrl} onChange={(e) => setActionUrl(e.target.value)} className="field" placeholder="/studio" />
              </Field>
              <div className="flex flex-wrap items-end gap-1.5">
                {QUICK_DESTINATIONS.slice(0, 4).map((href) => (
                  <button key={href} type="button" onClick={() => setActionUrl(href)} className="h-10 rounded-full border border-[var(--color-stone)] px-3 text-xs">
                    {href}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 rounded-[16px] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4 md:grid-cols-2">
              <Field label="Overlay text">
                <input value={overlayText} onChange={(e) => setOverlayText(e.target.value)} maxLength={220} className="field" placeholder="New in Sonara" />
              </Field>
              <Field label="Image upload">
                <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" />
              </Field>
              <label className="flex items-center gap-2 text-sm text-[var(--color-graphite)]">
                <input type="checkbox" checked={generateBackground} disabled={!!imageFile} onChange={(e) => setGenerateBackground(e.target.checked)} />
                Generate abstract background
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PALETTES.map((colors, index) => (
                  <button
                    key={colors.join("-")}
                    type="button"
                    onClick={() => setPalette(index)}
                    className={`h-8 w-12 rounded-lg border ${palette === index ? "border-[var(--color-ink)]" : "border-white"}`}
                    style={{ background: paletteBackground(index) }}
                    aria-label={`Palette ${index + 1}`}
                  />
                ))}
              </div>
            </div>

            <button type="submit" disabled={saving} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-5 text-sm font-medium text-[var(--color-paper)] disabled:opacity-40">
              <IonIcon name="megaphone-outline" size={16} />
              {saving ? "Sending..." : "Send announcement"}
            </button>
          </form>
        </section>

        <aside className="space-y-6">
          <section className="rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
            <h2 className="text-sm font-semibold">User preview</h2>
            <div className="mt-4 overflow-hidden rounded-[18px] border border-[var(--color-stone)] bg-[var(--color-ink)] text-[var(--color-paper)]">
              <div className="relative h-44">
                {previewImage ? (
                  <img src={previewImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="absolute inset-0" style={{ background: paletteBackground(palette) }} />
                )}
                <div className="absolute inset-0 bg-black/20" />
                <div className="absolute inset-x-4 bottom-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-white/75">
                    Sonara {category}
                  </div>
                  <div className="mt-1 text-xl font-semibold leading-tight">
                    {overlayText || title || "Announcement title"}
                  </div>
                </div>
              </div>
              <div className="p-4">
                <div className="text-sm font-semibold">{title || "Announcement title"}</div>
                <p className="mt-1 text-sm leading-relaxed text-white/78">
                  {body || "Announcement message will appear here."}
                </p>
              </div>
            </div>
          </section>
        </aside>
      </div>

      <section className="mt-6 rounded-[20px] border border-[var(--color-stone)] bg-white">
        <div className="flex items-center justify-between border-b border-[var(--color-stone)] px-5 py-4">
          <h2 className="text-sm font-semibold">Recent announcements</h2>
          <span className="text-xs text-[var(--color-smoke)]">
            {loading ? "Loading..." : `${items.length} total`}
          </span>
        </div>
        <div className="divide-y divide-[var(--color-stone)]">
          {items.map((item) => (
            <div key={item.id} className="grid gap-4 px-5 py-4 md:grid-cols-[120px_minmax(0,1fr)_160px]">
              <div className="relative h-20 overflow-hidden rounded-[14px] bg-[var(--color-warm-taupe)]">
                {item.image_url ? (
                  <img src={adminAssetUrl(item.image_url)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="absolute inset-0" style={{ background: paletteBackground(0) }} />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{item.category}</Badge>
                  <Badge>{item.audience}</Badge>
                  <span className="text-xs text-[var(--color-smoke)]">
                    {item.delivered_count} delivered
                  </span>
                </div>
                <h3 className="mt-2 truncate text-sm font-semibold">{item.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-[var(--color-smoke)]">{item.body}</p>
              </div>
              <div className="text-xs text-[var(--color-smoke)] md:text-right">
                <div>{dateLabel(item.created_at)}</div>
                <div className="mt-1 font-mono">{item.action_url || "No destination"}</div>
              </div>
            </div>
          ))}
          {!loading && items.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-[var(--color-smoke)]">
              No announcements yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-medium text-[var(--color-smoke)]">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-[var(--color-warm-taupe)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-smoke)]">
      {children}
    </span>
  );
}
