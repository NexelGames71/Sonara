"use client";

import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { IonIcon } from "@/components/IonIcon";
import { VoiceAvatar } from "@/components/VoiceAvatar";
import { Switch } from "@/components/ui";
import { AudioPlayerBar } from "@/components/audio/AudioPlayerBar";
import { useRequireAuth } from "@/lib/require-auth";
import { fetchVoices, generateSpeech, fetchGenerations, fetchGenerationAudio, fetchTemplates, fetchFavoriteVoiceIds, previewUrl, type Voice } from "@/lib/api";
import { languageMeta } from "@/lib/voiceMeta";
import { fetchTtsConfig, DEFAULT_TTS_CONFIG, type TtsConfig } from "@/lib/tts-config";

const DEFAULTS = {
  speed: 1,
  stability: 0.5,
  similarity: 0.75,
  style: 0,
  boost: true,
  langOverride: false,
};

/** A history row. `url` is the playable audio; server rows load it lazily on play. */
type HistItem = { id: string; text: string; voiceId: string; ts: number; url?: string };

const LANGUAGES: { code: string; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "pt", label: "Portuguese" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "zh", label: "Mandarin" },
];

export default function TextToSpeechPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--color-smoke)]">Loading…</div>}>
      <TextToSpeechInner />
    </Suspense>
  );
}

function TextToSpeechInner() {
  const { requireAuth } = useRequireAuth();
  const searchParams = useSearchParams();

  const [cfg, setCfg] = useState<TtsConfig>(DEFAULT_TTS_CONFIG);
  const [voices, setVoices] = useState<Voice[]>([]);
  const [selected, setSelected] = useState("");
  const [text, setText] = useState("");
  const [model, setModel] = useState("sonara-0.5");
  const [speed, setSpeed] = useState(DEFAULTS.speed);
  const [stability, setStability] = useState(DEFAULTS.stability);
  const [similarity, setSimilarity] = useState(DEFAULTS.similarity);
  const [style, setStyle] = useState(DEFAULTS.style);
  const [boost, setBoost] = useState(DEFAULTS.boost);
  const [format, setFormat] = useState(DEFAULT_TTS_CONFIG.output_formats[0]);
  const [langOverride, setLangOverride] = useState(DEFAULTS.langOverride);

  const [tab, setTab] = useState<"settings" | "history">("settings");
  const [voicePanel, setVoicePanel] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<HistItem[]>([]);
  const [promo, setPromo] = useState(true);
  const [language, setLanguage] = useState("en");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [pendingVoice, setPendingVoice] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastUrl = useRef<string | null>(null);

  useEffect(() => {
    fetchTtsConfig().then((c) => {
      setCfg(c);
      setModel(c.models[0]?.value ?? "sonara-0.5");
      setFormat(c.output_formats[0] ?? DEFAULT_TTS_CONFIG.output_formats[0]);
    });
  }, []);

  // Deep link from the Templates page: ?template=<id> prefills the script and
  // (once voices load) selects the template's voice.
  useEffect(() => {
    const tid = searchParams.get("template");
    if (!tid) return;
    fetchTemplates()
      .then((list) => {
        const t = list.find((x) => x.id === tid);
        if (t) {
          setText(t.script);
          if (t.voice_id) setPendingVoice(t.voice_id);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply a pending voice (from a template) once voices are available.
  useEffect(() => {
    if (!pendingVoice || voices.length === 0) return;
    const v = voices.find((x) => x.id === pendingVoice);
    if (v) {
      setSelected(v.id);
      setLanguage(v.language || "en");
    }
    setPendingVoice(null);
  }, [pendingVoice, voices]);

  // Load persisted history from the server so it survives navigation/reload.
  // Merges with any fresh in-session items, newest first, de-duped by id.
  useEffect(() => {
    fetchGenerations(50)
      .then((gens) => {
        const rows: HistItem[] = gens
          .filter((g) => g.status === "completed")
          .map((g) => ({
            id: g.id,
            text: g.text,
            voiceId: g.voice_id,
            ts: Date.parse(g.created_at) || Date.now(),
            // Presigned R2 URL from the list -> playHistory plays straight from
            // Cloudflare without a tunnel round trip (absolute URL only).
            url:
              g.audio_url && g.audio_url.startsWith("http")
                ? g.audio_url
                : undefined,
          }));
        setHistory((prev) => mergeHistory(prev, rows));
      })
      .catch(() => {
        /* not signed in / no history — leave as-is */
      });
  }, []);

  useEffect(() => {
    const requested = searchParams.get("voice");
    fetchVoices()
      .then((v) => {
        setVoices(v);
        if (v.length) {
          const chosen = (requested && v.find((x) => x.id === requested)) || v[0];
          setSelected(chosen.id);
          setLanguage(chosen.language || "en");
        }
      })
      .catch((e) => setError(`Could not reach the API: ${e.message}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedVoice = voices.find((v) => v.id === selected);
  const chars = text.length;
  const fileExt = format.toLowerCase().startsWith("mp3") ? "mp3" : "wav";
  const gatedGenerate = requireAuth(doGenerate);
  const gatedDownload = requireAuth(triggerDownload);
  const gatedPlayHistory = requireAuth(playHistory);

  // Play a history row. Fresh rows already hold a blob URL; persisted rows fetch
  // their audio on first play, then cache the URL so replays are instant.
  async function playHistory(item: HistItem) {
    setText(item.text);
    let url = item.url;
    if (!url) {
      try {
        const blob = await fetchGenerationAudio(item.id);
        url = URL.createObjectURL(blob);
        setHistory((h) => h.map((x) => (x.id === item.id ? { ...x, url } : x)));
      } catch {
        setError("Couldn't load that audio.");
        return;
      }
    }
    setAudioUrl(url);
    setTimeout(() => audioRef.current?.play().catch(() => {}), 80);
  }

  // Language options for the player bar, built from the loaded voices.
  const languageOptions = Array.from(new Set(voices.map((v) => v.language || "en"))).map((code) => {
    const meta = languageMeta(code);
    return { code, label: meta.label, country: meta.country, voice: voices.find((v) => (v.language || "en") === code)?.name ?? "" };
  });

  function selectVoice(id: string) {
    setSelected(id);
    const v = voices.find((x) => x.id === id);
    if (v) setLanguage(v.language || "en");
  }

  function seekTo(fraction: number) {
    const a = audioRef.current;
    if (!a || !a.duration) return;
    a.currentTime = Math.max(0, Math.min(1, fraction)) * a.duration;
  }

  function triggerDownload() {
    if (!audioUrl) return;
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = `sonara_${selected}.${fileExt}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  async function doGenerate() {
    if (!text.trim() || !selected || loading) return;
    setLoading(true);
    setProgress(0);
    setError(null);
    try {
      const { blob, generationId } = await generateSpeech(text, selected, speed, setProgress, model, {
        stability,
        similarity,
        style,
        speaker_boost: boost,
        output_format: format.toLowerCase().startsWith("mp3") ? "mp3" : "wav",
        // When the override is on, translate the text into the chosen language
        // in the background, then synthesize the translated words.
        ...(langOverride ? { language, translate: true } : {}),
      });
      const url = URL.createObjectURL(blob);
      lastUrl.current = url;
      setAudioUrl(url);
      const fresh: HistItem = {
        id: generationId || `local-${Date.now()}`,
        text: text.trim(),
        voiceId: selected,
        ts: Date.now(),
        url,
      };
      setHistory((h) => mergeHistory([fresh], h).slice(0, 100));
      setTimeout(() => audioRef.current?.play().catch(() => {}), 80);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setLoading(false);
      setProgress(0);
    }
  }

  function resetValues() {
    setSpeed(DEFAULTS.speed);
    setStability(DEFAULTS.stability);
    setSimilarity(DEFAULTS.similarity);
    setStyle(DEFAULTS.style);
    setBoost(DEFAULTS.boost);
    setFormat(cfg.output_formats[0] ?? DEFAULT_TTS_CONFIG.output_formats[0]);
    setLangOverride(DEFAULTS.langOverride);
  }

  return (
    <div className={`-m-4 flex h-[calc(100vh-56px)] flex-col md:-m-6 lg:-m-8 ${audioUrl ? "pb-[68px]" : ""}`}>
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-[var(--color-stone)] px-5 py-3">
        <IonIcon name="mic-outline" size={18} className="text-[var(--color-graphite)]" />
        <h1 className="text-[15px] font-semibold text-[var(--color-ink)]">{cfg.title}</h1>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* Editor */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="relative flex-1 overflow-y-auto px-6 py-6">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, cfg.max_chars))}
              placeholder={cfg.placeholder}
              className="h-full min-h-[220px] w-full resize-none border-0 bg-transparent text-[17px] leading-8 text-[var(--color-ink)] outline-none placeholder:text-[var(--color-ash)]"
            />
          </div>

          {/* Presets — shown before any text is entered, like ElevenLabs */}
          {!text && (
            <div className="px-6 pb-4">
              <div className="mb-2 text-[13px] text-[var(--color-smoke)]">Get started with</div>
              <div className="flex flex-wrap gap-2">
                {cfg.presets.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => setText(p.text)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-stone)] px-3 py-1.5 text-[13px] text-[var(--color-graphite)] transition-colors hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]"
                  >
                    <IonIcon name={p.icon} size={14} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Action bar */}
          <div className="flex items-center justify-between border-t border-[var(--color-stone)] px-6 py-3">
            <span className="text-[12px] tabular-nums text-[var(--color-smoke)]">
              {chars.toLocaleString()} / {cfg.max_chars.toLocaleString()} characters
            </span>
            <div className="flex items-center gap-3">
              {error && <span className="text-[12px] text-[var(--color-ember-orange)]">{error}</span>}
              <button
                onClick={gatedGenerate}
                disabled={loading || !text.trim() || !selected}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--color-ink)] px-5 text-sm font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Generating… {Math.round(progress * 100)}%
                  </>
                ) : (
                  <>
                    <IonIcon name="play-outline" size={16} />
                    Generate speech
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Settings panel */}
        <aside className="hidden w-[340px] shrink-0 overflow-y-auto border-l border-[var(--color-stone)] px-4 py-4 lg:block">
          {voicePanel ? (
            <VoiceBrowser
              voices={voices}
              value={selected}
              onSelect={(id) => {
                selectVoice(id);
                setVoicePanel(false);
              }}
              onBack={() => setVoicePanel(false)}
            />
          ) : (
          <>
          <div className="mb-4 flex gap-4 border-b border-[var(--color-stone)]">
            {(["settings", "history"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`-mb-px border-b-2 pb-2 text-[13px] font-medium capitalize transition-colors ${
                  tab === t
                    ? "border-[var(--color-ink)] text-[var(--color-ink)]"
                    : "border-transparent text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === "settings" ? (
            <div className="space-y-5">
              {promo && cfg.promo.enabled && (
                <div className="relative flex items-start gap-3 rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-warm-taupe)] p-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-ink)] text-[var(--color-paper)]">
                    <IonIcon name={cfg.promo.icon || "sparkles-outline"} size={18} />
                  </span>
                  <div className="pr-4">
                    <div className="text-[13px] font-semibold text-[var(--color-ink)]">{cfg.promo.title}</div>
                    <div className="mt-0.5 text-[12px] leading-relaxed text-[var(--color-smoke)]">
                      {cfg.promo.body}
                    </div>
                  </div>
                  <button onClick={() => setPromo(false)} className="absolute right-2 top-2 text-[var(--color-ash)] hover:text-[var(--color-ink)]" aria-label="Dismiss">
                    <IonIcon name="close-outline" size={16} />
                  </button>
                </div>
              )}

              <div>
                <div className="mb-1.5 text-[13px] font-medium text-[var(--color-ink)]">Voice</div>
                <button
                  onClick={() => setVoicePanel(true)}
                  className="flex h-11 w-full items-center gap-2.5 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-3 text-left hover:border-[var(--color-ink)]"
                >
                  {selectedVoice ? (
                    <>
                      <VoiceAvatar name={selectedVoice.name} icon={selectedVoice.avatar_icon} palette={selectedVoice.avatar_palette} imageUrl={selectedVoice.avatar_image_url} verified={selectedVoice.verified} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-sm text-[var(--color-ink)]">{selectedVoice.name}</span>
                    </>
                  ) : (
                    <span className="flex-1 text-sm text-[var(--color-smoke)]">Select a voice…</span>
                  )}
                  <IonIcon name="chevron-forward-outline" size={15} className="text-[var(--color-ash)]" />
                </button>
              </div>

              <SelectField
                label="Model"
                value={model}
                onChange={setModel}
                options={cfg.models}
                badge={(cfg.models[0]?.value ?? "").replace(/[^0-9.]/g, "") || undefined}
              />

              <Slider label="Speed" left="Slower" right="Faster" min={0.5} max={2} step={0.05} value={speed} onChange={setSpeed} />
              {cfg.show_stability && (
                <Slider label="Stability" left="More variable" right="More stable" min={0} max={1} step={0.01} value={stability} onChange={setStability} />
              )}
              {cfg.show_similarity && (
                <Slider label="Similarity" left="Low" right="High" min={0} max={1} step={0.01} value={similarity} onChange={setSimilarity} />
              )}
              {cfg.show_style && (
                <Slider label="Style Exaggeration" left="None" right="Exaggerated" min={0} max={1} step={0.01} value={style} onChange={setStyle} />
              )}

              {cfg.show_language_override && (
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-[var(--color-ink)]">Language Override</span>
                    <Switch checked={langOverride} onChange={setLangOverride} label="Language Override" />
                  </div>
                  {langOverride && (
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="mt-2 h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  )}
                  {langOverride && (
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--color-smoke)]">
                      Your text is translated to {LANGUAGES.find((l) => l.code === language)?.label ?? "the selected language"} before it&apos;s spoken.
                    </p>
                  )}
                </div>
              )}

              <div>
                <div className="mb-1.5 text-[13px] font-medium text-[var(--color-ink)]">Output Format</div>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]"
                >
                  {cfg.output_formats.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--color-stone)] pt-4">
                {cfg.show_speaker_boost ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-medium text-[var(--color-ink)]">Speaker boost</span>
                    <Switch checked={boost} onChange={setBoost} label="Speaker boost" />
                  </div>
                ) : (
                  <span />
                )}
                <button onClick={resetValues} className="text-[12px] text-[var(--color-smoke)] hover:text-[var(--color-ink)]">
                  Reset values
                </button>
              </div>
            </div>
          ) : (
            <HistoryList items={history} voices={voices} onPlay={gatedPlayHistory} />
          )}
          </>
          )}
        </aside>
      </div>

      {/* Shared homepage/studio audio player bar (fixed bottom). */}
      {audioUrl && (
        <AudioPlayerBar
          audioRef={audioRef}
          audioUrl={audioUrl}
          playing={playing}
          currentTime={currentTime}
          duration={duration}
          text={text}
          voiceName={selectedVoice?.name || "Sonara"}
          downloadName={`sonara_${selected}.${fileExt}`}
          language={language}
          onLanguageChange={setLanguage}
          languageOptions={languageOptions}
          onSeek={seekTo}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={setCurrentTime}
          onLoadedMetadata={setDuration}
          requireAuth={gatedDownload}
        />
      )}
    </div>
  );
}

// --- Voice browser (ElevenLabs-style takeover panel) -----------------------
function VoiceBrowser({
  voices,
  value,
  onSelect,
  onBack,
}: {
  voices: Voice[];
  value: string;
  onSelect: (id: string) => void;
  onBack: () => void;
}) {
  const [q, setQ] = useState("");
  const [browserTab, setBrowserTab] = useState<"explore" | "mine">("explore");
  const [sortAZ, setSortAZ] = useState(false);
  const [filters, setFilters] = useState({ language: "", accent: "", category: "", gender: "" });
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetchFavoriteVoiceIds().then(setFavorites).catch(() => setFavorites([]));
  }, []);

  const uniq = (xs: string[]) => Array.from(new Set(xs.filter(Boolean)));
  const opts = useMemo(
    () => ({
      language: uniq(voices.map((v) => v.language)),
      accent: uniq(voices.map((v) => v.accent)),
      category: uniq(voices.map((v) => v.voice_type)),
      gender: uniq(voices.map((v) => v.gender)),
    }),
    [voices]
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = voices.filter((v) => {
      if (browserTab === "mine" && !favorites.includes(v.id)) return false;
      if (filters.language && v.language !== filters.language) return false;
      if (filters.accent && v.accent !== filters.accent) return false;
      if (filters.category && v.voice_type !== filters.category) return false;
      if (filters.gender && v.gender !== filters.gender) return false;
      if (needle && !`${v.name} ${v.description} ${v.accent} ${v.language} ${v.voice_type}`.toLowerCase().includes(needle))
        return false;
      return true;
    });
    if (sortAZ) list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [voices, q, browserTab, favorites, filters, sortAZ]);

  function togglePreview(v: Voice) {
    if (previewId === v.id) {
      audioRef.current?.pause();
      setPreviewId(null);
      return;
    }
    setPreviewId(v.id);
    const el = audioRef.current;
    if (el) {
      el.src = previewUrl(v.id);
      el.play().catch(() => setPreviewId(null));
    }
  }

  const setFilter = (k: keyof typeof filters, val: string) => setFilters((f) => ({ ...f, [k]: val }));

  return (
    <div className="flex h-full flex-col">
      <audio ref={audioRef} className="hidden" onEnded={() => setPreviewId(null)} />
      {/* Header */}
      <div className="mb-2 flex items-center gap-2">
        <button
          onClick={onBack}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]"
          aria-label="Back"
        >
          <IonIcon name="arrow-back-outline" size={18} />
        </button>
        <span className="font-display text-lg text-[var(--color-ink)]">Select a voice</span>
      </div>

      {/* Explore / My Voices tabs */}
      <div className="mb-3 flex gap-4 border-b border-[var(--color-stone)]">
        {([["explore", "Explore"], ["mine", "My Voices"]] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setBrowserTab(id)}
            className={`-mb-px border-b-2 pb-2 text-[13px] font-medium transition-colors ${
              browserTab === id
                ? "border-[var(--color-ink)] text-[var(--color-ink)]"
                : "border-transparent text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Search + sort */}
      <div className="mb-2 flex items-center gap-2">
        <div className="relative flex-1">
          <IonIcon name="search-outline" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-ash)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Start typing to search…"
            className="h-9 w-full rounded-full border border-[var(--color-stone)] bg-[var(--color-eggshell)] pl-9 pr-3 text-[13px] outline-none focus:border-[var(--color-ink)]"
          />
        </div>
        <button
          onClick={() => setSortAZ((s) => !s)}
          title={sortAZ ? "Sorted A–Z" : "Sort A–Z"}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
            sortAZ ? "border-[var(--color-ink)] text-[var(--color-ink)]" : "border-[var(--color-stone)] text-[var(--color-graphite)] hover:border-[var(--color-ink)]"
          }`}
          aria-label="Sort"
        >
          <IonIcon name="swap-vertical-outline" size={16} />
        </button>
      </div>

      {/* Filter chips */}
      <div className="mb-3 flex flex-wrap gap-1.5">
        <FilterMenu label="Language" value={filters.language} options={opts.language} format={(c) => languageMeta(c).label} onChange={(v) => setFilter("language", v)} />
        <FilterMenu label="Accent" value={filters.accent} options={opts.accent} onChange={(v) => setFilter("accent", v)} />
        <FilterMenu label="Category" value={filters.category} options={opts.category} onChange={(v) => setFilter("category", v)} />
        <FilterMenu label="Gender" value={filters.gender} options={opts.gender} onChange={(v) => setFilter("gender", v)} />
      </div>

      {/* List */}
      <div className="-mx-1 flex-1 space-y-0.5 overflow-y-auto px-1 pb-4">
        {filtered.length === 0 ? (
          <div className="px-2 py-6 text-center text-[13px] text-[var(--color-smoke)]">
            {browserTab === "mine" ? "No saved voices yet." : "No voices match."}
          </div>
        ) : (
          filtered.map((v) => {
            const selected = v.id === value;
            return (
              <div
                key={v.id}
                onClick={() => onSelect(v.id)}
                className={`group relative flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-[var(--color-warm-taupe)] ${selected ? "bg-[var(--color-warm-taupe)]" : ""}`}
              >
                <VoiceAvatar name={v.name} icon={v.avatar_icon} palette={v.avatar_palette} imageUrl={v.avatar_image_url} verified={v.verified} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1 text-[13px] font-medium text-[var(--color-ink)]">
                    <span className="truncate">{v.name}</span>
                    {selected && <IonIcon name="checkmark-circle" size={13} className="shrink-0 text-[var(--color-ink)]" />}
                  </div>
                  <div className="truncate text-[11px] text-[var(--color-smoke)]">
                    {v.description || [v.accent, v.language].filter(Boolean).join(" · ")}
                  </div>
                </div>
                {v.has_preview && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePreview(v);
                    }}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--color-graphite)] opacity-0 transition-opacity hover:bg-[var(--color-stone)] group-hover:opacity-100"
                    aria-label={previewId === v.id ? "Stop preview" : "Play preview"}
                  >
                    <IonIcon name={previewId === v.id ? "pause" : "play"} size={14} />
                  </button>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuId((m) => (m === v.id ? null : v.id));
                  }}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--color-graphite)] hover:bg-[var(--color-stone)]"
                  aria-label="More"
                >
                  <IonIcon name="ellipsis-vertical" size={15} />
                </button>
                {menuId === v.id && (
                  <div
                    className="absolute right-2 top-11 z-30 w-40 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-1 shadow-[var(--shadow-lift)]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MenuItem icon="checkmark-outline" label="Use this voice" onClick={() => { onSelect(v.id); setMenuId(null); }} />
                    <MenuItem
                      icon="copy-outline"
                      label="Copy voice ID"
                      onClick={() => {
                        navigator.clipboard?.writeText(v.id).catch(() => {});
                        setMenuId(null);
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/** A filter dropdown chip: shows "Label" until chosen, then "value ✕". */
function FilterMenu({
  label,
  value,
  options,
  onChange,
  format,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
  format?: (v: string) => string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);
  if (options.length === 0) return null;
  const active = !!value;
  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => (active ? onChange("") : setOpen((o) => !o))}
        className={`flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
          active
            ? "border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-paper)]"
            : "border-[var(--color-stone)] text-[var(--color-graphite)] hover:border-[var(--color-ink)]"
        }`}
      >
        {active ? (
          <>
            {format ? format(value) : value}
            <IonIcon name="close" size={12} />
          </>
        ) : (
          <>
            <IonIcon name="add" size={12} />
            {label}
          </>
        )}
      </button>
      {open && !active && (
        <div className="absolute left-0 top-8 z-30 max-h-56 w-40 overflow-y-auto rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-1 shadow-[var(--shadow-lift)]">
          {options.map((o) => (
            <button
              key={o}
              onClick={() => {
                onChange(o);
                setOpen(false);
              }}
              className="block w-full truncate rounded-md px-2 py-1.5 text-left text-[13px] capitalize text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)]"
            >
              {format ? format(o) : o}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-[var(--color-graphite)] hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"
    >
      <IonIcon name={icon} size={14} className="text-[var(--color-smoke)]" />
      {label}
    </button>
  );
}

function SelectField({ label, value, onChange, options, badge }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; badge?: string }) {
  return (
    <div>
      <div className="mb-1.5 text-[13px] font-medium text-[var(--color-ink)]">{label}</div>
      <div className="relative">
        {badge && (
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 rounded bg-[var(--color-ink)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-paper)]">
            {badge}
          </span>
        )}
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] text-sm outline-none focus:border-[var(--color-ink)] ${badge ? "pl-11 pr-2.5" : "px-2.5"}`}
        >
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>
    </div>
  );
}

function Slider({ label, left, right, min, max, step, value, onChange }: { label: string; left: string; right: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="mb-2 text-[13px] font-medium text-[var(--color-ink)]">{label}</div>
      <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--color-smoke)]">
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--color-ink)]" />
    </div>
  );
}

function HistoryList({
  items,
  voices,
  onPlay,
}: {
  items: HistItem[];
  voices: Voice[];
  onPlay: (item: HistItem) => void;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--color-stone)] p-8 text-center text-[13px] text-[var(--color-smoke)]">
        Your speech generations will appear here, saved to your account.
      </div>
    );
  }
  return (
    <div className="space-y-2">
      {items.map((it) => {
        const voiceName = voices.find((v) => v.id === it.voiceId)?.name || it.voiceId;
        return (
          <button
            key={it.id}
            onClick={() => onPlay(it)}
            className="flex w-full items-center gap-2.5 rounded-lg border border-[var(--color-stone)] p-2.5 text-left hover:border-[var(--color-ink)]"
          >
            <IonIcon name="play-circle-outline" size={20} className="shrink-0 text-[var(--color-graphite)]" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] text-[var(--color-ink)]">{it.text}</div>
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-smoke)]">
                <span className="truncate">{voiceName}</span>
                <span className="text-[var(--color-ash)]">·</span>
                <span className="shrink-0">{fmtStamp(it.ts)}</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

/** Merge two history lists: de-dupe by id (keeping whichever has a blob url),
 *  newest first by timestamp. */
function mergeHistory(a: HistItem[], b: HistItem[]): HistItem[] {
  const byId = new Map<string, HistItem>();
  for (const it of [...a, ...b]) {
    const existing = byId.get(it.id);
    byId.set(it.id, existing ? { ...existing, ...it, url: it.url ?? existing.url } : it);
  }
  return [...byId.values()].sort((x, y) => y.ts - x.ts);
}

/** Compact datestamp: time for today, "Mon D, h:mm" for older, with year if not this year. */
function fmtStamp(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  };
  if (d.getFullYear() !== now.getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString(undefined, opts);
}
