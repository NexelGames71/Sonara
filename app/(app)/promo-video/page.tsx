"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IonIcon } from "@/components/IonIcon";
import {
  fetchPageStatus,
  fetchPromoVideo,
  fetchPromoVideoFile,
  fetchPromoVideos,
  generatePromoVideo,
  type PromoVideo,
  type PromoVideoRequest,
} from "@/lib/api";
import { useRequireAuth } from "@/lib/require-auth";
import { useWorkspace } from "@/lib/workspace-context";

type VideoTile = PromoVideo & { objectUrl?: string };

const STYLE_PRESETS = [
  "premium, clean, cinematic product promo",
  "bright startup launch film, energetic camera motion",
  "minimal studio product reveal, soft reflections",
  "social ad, punchy edits, colorful lighting",
];

const ASPECTS: Array<PromoVideoRequest["aspect_ratio"]> = ["16:9", "9:16", "1:1"];

export default function PromoVideoPage() {
  const { requireAuth, user, loading: authLoading } = useRequireAuth();
  const { current: workspace } = useWorkspace();
  const [productName, setProductName] = useState("Sonara Studio");
  const [productDescription, setProductDescription] = useState(
    "an AI voice studio that turns scripts into polished narration for creators"
  );
  const [audience, setAudience] = useState("creators, educators, and small teams");
  const [callToAction, setCallToAction] = useState("Create your first voiceover");
  const [style, setStyle] = useState(STYLE_PRESETS[0]);
  const [aspectRatio, setAspectRatio] =
    useState<PromoVideoRequest["aspect_ratio"]>("16:9");
  const [durationSeconds, setDurationSeconds] = useState(2);
  const [seed, setSeed] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<VideoTile | null>(null);
  const [videos, setVideos] = useState<VideoTile[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [pageEnabled, setPageEnabled] = useState<boolean | null>(null);
  const objectUrls = useRef<string[]>([]);

  function trackObjectUrl(blob: Blob) {
    const url = URL.createObjectURL(blob);
    objectUrls.current.push(url);
    return url;
  }

  async function hydrateVideo(row: PromoVideo): Promise<VideoTile> {
    if (row.status === "completed" && row.video_url) {
      const blob = await fetchPromoVideoFile(row.id);
      return { ...row, objectUrl: trackObjectUrl(blob) };
    }
    return row;
  }

  async function waitForVideo(videoId: string): Promise<VideoTile> {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const row = await fetchPromoVideo(videoId);
      if (row.status === "completed") return hydrateVideo(row);
      if (row.status === "failed") {
        throw new Error(row.error || "Video generation failed");
      }
      setActive((current) =>
        current?.id === row.id ? { ...current, ...row } : current
      );
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
    throw new Error("Video generation is still running. Check recent videos shortly.");
  }

  const loadVideos = useCallback(async () => {
    if (authLoading || !user || pageEnabled !== true) return;
    const rows = await fetchPromoVideos(12);
    const hydrated: VideoTile[] = [];
    for (const row of rows) {
      try {
        hydrated.push(await hydrateVideo(row));
      } catch {
        hydrated.push(row);
      }
    }
    setVideos(hydrated);
    setActive((current) => current ?? hydrated.find((v) => v.objectUrl) ?? null);
  }, [authLoading, pageEnabled, user]);

  useEffect(() => {
    fetchPageStatus()
      .then((status) => setPageEnabled(status.pages.promo_video.enabled))
      .catch(() => setPageEnabled(false));
  }, []);

  useEffect(() => {
    void loadVideos().catch(() => {});
    return () => {
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrls.current = [];
    };
  }, [loadVideos, workspace?.id]);

  useEffect(() => {
    if (!active || !["queued", "running"].includes(active.status)) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  const estimatedFrames = useMemo(() => {
    const target = durationSeconds * 16;
    return (Math.floor((target - 2) / 8) + 1) * 8 + 1;
  }, [durationSeconds]);

  const gatedGenerate = requireAuth(async () => {
    if (pageEnabled !== true) {
      setError("Promo Video is disabled for this release.");
      return;
    }
    if (!productName.trim() || !productDescription.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const row = await generatePromoVideo({
        product_name: productName.trim(),
        product_description: productDescription.trim(),
        audience: audience.trim(),
        call_to_action: callToAction.trim(),
        style: style.trim(),
        aspect_ratio: aspectRatio,
        duration_seconds: durationSeconds,
        seed: seed.trim() ? Number(seed) : undefined,
      });
      setActive(row);
      setVideos((prev) => [row, ...prev].slice(0, 12));
      const next = await waitForVideo(row.id);
      setActive(next);
      setVideos((prev) =>
        [next, ...prev.filter((video) => video.id !== next.id)].slice(0, 12)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Video generation failed");
      void loadVideos().catch(() => {});
    } finally {
      setBusy(false);
    }
  });

  if (pageEnabled === false) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl text-[var(--color-ink)]">
          Promo Video is off
        </h1>
        <p className="mt-3 text-sm text-[var(--color-smoke)]">
          This page is disabled from Admin Page Status while the video generator
          is held for a future release.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-4 sm:px-5">
      <section className="flex flex-col gap-3 border-b border-[var(--color-line)] pb-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-[var(--color-ink)]">
              Promo Video
            </h1>
            <span className="rounded-full bg-black px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
              LTX
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[var(--color-ink-muted)]">
            {workspace?.name || "Workspace"} clips use ltxv-2b-0.9.8-distilled-fp8.
          </p>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-[390px_minmax(0,1fr)]">
        <form
          className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void gatedGenerate();
          }}
        >
          <div className="space-y-4">
            <Field label="Product">
              <input
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-eggshell)] px-3 py-2 text-sm outline-none focus:border-[var(--color-ink)]"
                maxLength={160}
              />
            </Field>

            <Field label="Scene">
              <textarea
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                className="min-h-28 w-full resize-none rounded-xl border border-[var(--color-line)] bg-[var(--color-eggshell)] px-3 py-2 text-sm leading-6 outline-none focus:border-[var(--color-ink)]"
                maxLength={800}
              />
            </Field>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <Field label="Audience">
                <input
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-eggshell)] px-3 py-2 text-sm outline-none focus:border-[var(--color-ink)]"
                  maxLength={220}
                />
              </Field>
              <Field label="CTA">
                <input
                  value={callToAction}
                  onChange={(e) => setCallToAction(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-eggshell)] px-3 py-2 text-sm outline-none focus:border-[var(--color-ink)]"
                  maxLength={160}
                />
              </Field>
            </div>

            <Field label="Style">
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-eggshell)] px-3 py-2 text-sm outline-none focus:border-[var(--color-ink)]"
              >
                {STYLE_PRESETS.map((preset) => (
                  <option key={preset} value={preset}>
                    {preset}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-3 gap-2">
              {ASPECTS.map((aspect) => (
                <button
                  key={aspect}
                  type="button"
                  onClick={() => setAspectRatio(aspect)}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium ${
                    aspectRatio === aspect
                      ? "border-black bg-black text-white"
                      : "border-[var(--color-line)] bg-[var(--color-eggshell)] text-[var(--color-ink)]"
                  }`}
                >
                  {aspect}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Seconds">
                <input
                  type="number"
                  min={2}
                  max={3}
                  value={durationSeconds}
                  onChange={(e) => setDurationSeconds(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-eggshell)] px-3 py-2 text-sm outline-none focus:border-[var(--color-ink)]"
                />
              </Field>
              <Field label="Seed">
                <input
                  inputMode="numeric"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value.replace(/\D/g, ""))}
                  placeholder="Auto"
                  className="w-full rounded-xl border border-[var(--color-line)] bg-[var(--color-eggshell)] px-3 py-2 text-sm outline-none focus:border-[var(--color-ink)]"
                />
              </Field>
            </div>

            <div className="rounded-xl bg-[var(--color-cream)] px-3 py-2 text-xs text-[var(--color-ink-muted)]">
              {aspectRatio} - {estimatedFrames} frames - 16 fps
            </div>

            {error && (
              <div className="rounded-xl border border-[rgba(255,71,4,0.25)] bg-[rgba(255,71,4,0.08)] px-3 py-2 text-xs leading-5 text-[var(--color-ember-orange)]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-black px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? (
                <>
                  <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                  Generating
                </>
              ) : (
                <>
                  <IonIcon name="sparkles-outline" size={16} />
                  Generate video
                </>
              )}
            </button>
          </div>
        </form>

        <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--color-ink)]">
                  Preview
                </h2>
                {active && <StatusPill status={active.status} />}
              </div>
              <p className="text-xs text-[var(--color-ink-muted)]">
                {active
                  ? `${active.width} x ${active.height} - ${active.num_frames} frames - ${active.frame_rate} fps - seed ${active.seed}`
                  : "No video selected"}
              </p>
            </div>
            {active?.objectUrl && (
              <a
                href={active.objectUrl}
                download={`sonara_promo_${active.id.slice(0, 8)}.mp4`}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--color-line)] bg-[var(--color-eggshell)] px-3 py-2 text-xs font-medium"
              >
                <IonIcon name="download-outline" size={14} />
                Download
              </a>
            )}
          </div>

          <div className="flex aspect-video min-h-[280px] items-center justify-center overflow-hidden rounded-2xl bg-black">
            {active?.objectUrl ? (
              <video
                key={active.objectUrl}
                src={active.objectUrl}
                controls
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="text-center text-sm text-white/70">
                <IonIcon name="videocam-outline" size={36} />
                <div className="mt-2">
                  {active?.status === "running"
                    ? "LTX is generating this clip"
                    : active?.status === "queued"
                      ? "Waiting for the video worker"
                      : "Generated MP4s appear here"}
                </div>
                {active && ["queued", "running"].includes(active.status) && (
                  <div className="mt-1 text-xs text-white/50">
                    Started {formatElapsed(active.created_at, now)} ago
                  </div>
                )}
              </div>
            )}
          </div>

          {active && (
            <p className="mt-3 line-clamp-3 text-xs leading-5 text-[var(--color-ink-muted)]">
              {active.status === "failed" && active.error ? active.error : active.prompt}
            </p>
          )}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <IonIcon name="time-outline" size={15} />
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
            Recent videos
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {videos.map((video) => (
            <button
              key={video.id}
              type="button"
              onClick={() => setActive(video)}
              className="overflow-hidden rounded-2xl border border-[var(--color-line)] bg-[var(--color-eggshell)] text-left transition-colors hover:border-black"
            >
              <div className="flex aspect-video items-center justify-center bg-black">
                {video.objectUrl ? (
                  <video
                    src={video.objectUrl}
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="text-center">
                    <StatusPill status={video.status} dark />
                    {["queued", "running"].includes(video.status) && (
                      <div className="mt-2 text-xs text-white/50">
                        {formatElapsed(video.created_at, now)}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="p-3">
                <div className="truncate text-sm font-semibold text-[var(--color-ink)]">
                  {video.product_name}
                </div>
                <div className="mt-1 text-xs text-[var(--color-ink-muted)]">
                  {video.width} x {video.height} - {video.num_frames} frames -{" "}
                  {video.frame_rate} fps
                </div>
                <div className="mt-1 text-xs text-[var(--color-ink-muted)]">
                  {new Date(video.created_at).toLocaleString()}
                </div>
                {video.status === "failed" && video.error && (
                  <div className="mt-2 line-clamp-2 text-xs leading-5 text-[var(--color-ember-orange)]">
                    {video.error}
                  </div>
                )}
              </div>
            </button>
          ))}
          {videos.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[var(--color-line)] p-8 text-sm text-[var(--color-ink-muted)]">
              No promo videos yet.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StatusPill({
  status,
  dark = false,
}: {
  status: string;
  dark?: boolean;
}) {
  const normalized = status.toLowerCase();
  const label =
    normalized === "running"
      ? "Generating"
      : normalized === "queued"
        ? "Queued"
        : normalized === "completed"
          ? "Ready"
          : normalized === "failed"
            ? "Failed"
            : status;
  const tone =
    normalized === "failed"
      ? dark
        ? "bg-[#e34948]/20 text-red-100"
        : "bg-[rgba(255,71,4,0.08)] text-[var(--color-ember-orange)]"
      : normalized === "completed"
        ? dark
          ? "bg-[#1baf7a]/20 text-emerald-100"
          : "bg-[rgba(27,175,122,0.10)] text-[#1baf7a]"
        : dark
          ? "bg-white/10 text-white"
          : "bg-black text-white";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${tone}`}
    >
      {normalized === "running" && (
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
      )}
      {label}
    </span>
  );
}

function formatElapsed(createdAt: string, now: number) {
  const started = new Date(createdAt).getTime();
  if (!Number.isFinite(started)) return "just now";
  const totalSeconds = Math.max(0, Math.floor((now - started) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes <= 0) return `${seconds}s`;
  return `${minutes}m ${seconds.toString().padStart(2, "0")}s`;
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}
