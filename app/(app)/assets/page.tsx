"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { IonIcon } from "@/components/IonIcon";
import { AudioPlayerBar } from "@/components/audio/AudioPlayerBar";
import {
  fetchVoices,
  fetchGenerations,
  fetchGenerationAudio,
  deleteGeneration,
  cardBackgroundImageUrl,
  type Voice,
} from "@/lib/api";
import { languageMeta } from "@/lib/voiceMeta";

type Asset = {
  id: string;
  text: string;
  voiceId: string;
  ts: number;
  duration: number | null;
  bg: string | null;
  url?: string;
};

/** Assets — the workspace's library of generated speech: play, download, delete. */
export default function AssetsPage() {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Playback (shared bottom bar).
  const [current, setCurrent] = useState<Asset | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [language, setLanguage] = useState("en");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetchVoices().then(setVoices).catch(() => setVoices([]));
    fetchGenerations(200)
      .then((gens) =>
        setAssets(
          gens
            .filter((g) => g.status === "completed")
            .map((g) => ({
              id: g.id,
              text: g.text,
              voiceId: g.voice_id,
              ts: Date.parse(g.created_at) || Date.now(),
              duration: g.duration_seconds,
              bg: cardBackgroundImageUrl(g.card_background_id),
              // Presigned R2 URL from the list -> play() uses it directly
              // (straight from Cloudflare, no tunnel). Absolute URL only.
              url:
                g.audio_url && g.audio_url.startsWith("http")
                  ? g.audio_url
                  : undefined,
            }))
        )
      )
      .catch(() => setError("Sign in to see your assets."))
      .finally(() => setLoading(false));
  }, []);

  const voiceName = (id: string) => voices.find((v) => v.id === id)?.name || id;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return assets;
    return assets.filter(
      (a) => a.text.toLowerCase().includes(needle) || voiceName(a.voiceId).toLowerCase().includes(needle)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assets, q, voices]);

  async function ensureUrl(a: Asset): Promise<string | null> {
    if (a.url) return a.url;
    try {
      const blob = await fetchGenerationAudio(a.id);
      const url = URL.createObjectURL(blob);
      setAssets((list) => list.map((x) => (x.id === a.id ? { ...x, url } : x)));
      return url;
    } catch {
      setError("Couldn't load that audio.");
      return null;
    }
  }

  async function play(a: Asset) {
    const url = await ensureUrl(a);
    if (!url) return;
    setCurrent(a);
    setLanguage(voices.find((v) => v.id === a.voiceId)?.language || "en");
    setAudioUrl(url);
    setTimeout(() => audioRef.current?.play().catch(() => {}), 80);
  }

  async function download(a: Asset) {
    const url = await ensureUrl(a);
    if (!url) return;
    const el = document.createElement("a");
    el.href = url;
    el.download = `sonara_${a.voiceId}_${a.id.slice(0, 8)}.wav`;
    document.body.appendChild(el);
    el.click();
    document.body.removeChild(el);
  }

  async function remove(a: Asset) {
    if (!confirm("Delete this audio? This cannot be undone.")) return;
    try {
      await deleteGeneration(a.id);
      setAssets((list) => list.filter((x) => x.id !== a.id));
      if (current?.id === a.id) {
        setAudioUrl(null);
        setCurrent(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Delete failed");
    }
  }

  function seekTo(fraction: number) {
    const el = audioRef.current;
    if (!el || !el.duration) return;
    el.currentTime = Math.max(0, Math.min(1, fraction)) * el.duration;
  }

  const languageOptions = Array.from(new Set(voices.map((v) => v.language || "en"))).map((code) => {
    const meta = languageMeta(code);
    return { code, label: meta.label, country: meta.country, voice: voices.find((v) => (v.language || "en") === code)?.name ?? "" };
  });

  return (
    <div className={`mx-auto max-w-5xl ${audioUrl ? "pb-24" : ""}`}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-[var(--color-ink)]">Your Assets</h1>
          <p className="mt-1 text-sm text-[var(--color-smoke)]">
            {assets.length} generation{assets.length === 1 ? "" : "s"} · saved to your workspace
          </p>
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search text or voice…"
          className="h-9 min-w-[240px] rounded-full border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-4 text-[13px] outline-none focus:border-[var(--color-ink)]"
        />
      </header>

      {error && <p className="mb-3 text-[13px] text-[var(--color-ember-orange)]">{error}</p>}

      {loading ? (
        <div className="text-sm text-[var(--color-smoke)]">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--color-stone)] p-12 text-center">
          <IonIcon name="folder-open-outline" size={28} className="text-[var(--color-ash)]" />
          <p className="mt-2 text-sm text-[var(--color-smoke)]">
            {assets.length === 0 ? "No audio yet. Generate speech and it'll appear here." : "No assets match your search."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((a) => {
            const isCurrent = current?.id === a.id;
            return (
              <div key={a.id} className="group">
                {/* Cover — click to play/pause */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => (isCurrent && playing ? audioRef.current?.pause() : play(a))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      isCurrent && playing ? audioRef.current?.pause() : play(a);
                    }
                  }}
                  className="relative flex aspect-[16/9] cursor-pointer items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_32%),linear-gradient(135deg,#3b1718,#1f1111)] transition-transform group-hover:-translate-y-0.5"
                  style={
                    a.bg
                      ? {
                          backgroundImage: `linear-gradient(rgba(20,12,12,.18), rgba(20,12,12,.4)), url(${a.bg})`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }
                      : undefined
                  }
                >
                  <div className="absolute inset-0 bg-black/10" />
                  {/* Play / pause orb */}
                  <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-white/25 bg-white/12 shadow-[0_10px_30px_rgba(0,0,0,0.25)] backdrop-blur-sm">
                    {isCurrent && playing ? (
                      <IonIcon name="pause" size={24} className="text-white" />
                    ) : (
                      <img
                        src="/sonara-icon.png"
                        alt=""
                        aria-hidden="true"
                        className="h-9 w-9 rounded-full object-contain drop-shadow-[0_1px_6px_rgba(255,255,255,0.28)]"
                      />
                    )}
                  </div>
                  <span className="absolute bottom-3 right-3 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-[var(--color-ink)] shadow-sm">
                    {a.duration != null ? fmtDur(a.duration) : "Audio"}
                  </span>
                  {/* Actions — revealed on hover, high-contrast on the dark cover */}
                  <div className="absolute right-2.5 top-2.5 flex gap-1.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        void download(a);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[var(--color-ink)] shadow-md ring-1 ring-black/5 transition-transform hover:scale-105"
                      aria-label="Download"
                      title="Download"
                    >
                      <IonIcon name="download-outline" size={16} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        void remove(a);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[var(--color-ember-orange)] shadow-md ring-1 ring-black/5 transition-colors hover:bg-[var(--color-ember-orange)] hover:text-white"
                      aria-label="Delete"
                      title="Delete"
                    >
                      <IonIcon name="trash-outline" size={15} />
                    </button>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-[var(--color-ink)]">
                  {a.text}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--color-smoke)]">
                  <span className="truncate">{voiceName(a.voiceId)}</span>
                  <span className="text-[var(--color-ash)]">·</span>
                  <span className="shrink-0">{fmtStamp(a.ts)}</span>
                </p>
              </div>
            );
          })}
        </div>
      )}

      {audioUrl && current && (
        <AudioPlayerBar
          audioRef={audioRef}
          audioUrl={audioUrl}
          playing={playing}
          currentTime={currentTime}
          duration={duration}
          text={current.text}
          voiceName={voiceName(current.voiceId)}
          downloadName={`sonara_${current.voiceId}_${current.id.slice(0, 8)}.wav`}
          language={language}
          onLanguageChange={setLanguage}
          languageOptions={languageOptions}
          onSeek={seekTo}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={setCurrentTime}
          onLoadedMetadata={setDuration}
        />
      )}
    </div>
  );
}

function fmtStamp(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString())
    return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" };
  if (d.getFullYear() !== now.getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString(undefined, opts);
}

function fmtDur(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.round(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}
