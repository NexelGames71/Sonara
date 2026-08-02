"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  cardBackgroundImageUrl,
  fetchBillingStatus,
  fetchVoices,
  generateSpeech,
  fetchGenerations,
  fetchGenerationAudio,
  type BillingStatus,
  type ScriptTemplate,
  type Voice,
} from "@/lib/api";
import { useRequireAuth } from "@/lib/require-auth";
import { ComposerCard, type ToolId } from "@/components/studio/ComposerCard";
import { SpeechTool } from "@/components/studio/SpeechTool";
import { VoiceChangerTool } from "@/components/studio/VoiceChangerTool";
import { VoiceIsolatorTool } from "@/components/studio/VoiceIsolatorTool";
import {
  RecentGenerations,
  type RecentItem,
} from "@/components/studio/RecentGenerations";
import { StudioVoiceLibrary } from "@/components/studio/StudioVoiceLibrary";
import { PromoBanner } from "@/components/studio/PromoBanner";
import { TemplatesRow } from "@/components/studio/TemplatesRow";
import { EmptyCard } from "@/components/studio/EmptyCard";
import { AudioPlayerBar } from "@/components/audio/AudioPlayerBar";
import { UsageMeter } from "@/components/studio/UsageMeter";
import { useAuth } from "@/lib/auth-context";
import { useWorkspace } from "@/lib/workspace-context";
import { VoiceAvatar } from "@/components/VoiceAvatar";
import { languageMeta } from "@/lib/voiceMeta";

const SAMPLE_TEXT =
  "In a quiet corner of the studio, a single voice began to speak — warm, unhurried, and unmistakably alive. This is Sonara.";

const LANGUAGE_LABELS: Record<string, { label: string; flag: string }> = {
  en: { label: "English", flag: "🇺🇸" },
  es: { label: "Spanish", flag: "🇪🇸" },
  fr: { label: "French", flag: "🇫🇷" },
  de: { label: "German", flag: "🇩🇪" },
  it: { label: "Italian", flag: "🇮🇵" },
  pt: { label: "Portuguese", flag: "🇵🇹" },
  ja: { label: "Japanese", flag: "🇯🇵" },
  ko: { label: "Korean", flag: "🇰🇷" },
  zh: { label: "Mandarin", flag: "🇨🇳" },
};
const FALLBACK_LANG = { label: "Unknown", flag: "🌐" };

type View = "home" | "voice" | "templates" | "assets";

/**
 * The studio page reads `?voice=<id>` from the URL on mount via
 * `useSearchParams`. Next 15 requires that hooks reading the search
 * params be inside a Suspense boundary, so the page export wraps the
 * inner component in one and renders a skeleton fallback.
 */
export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-8">
          <div className="h-64 animate-pulse rounded-2xl bg-[var(--color-cream-deep)]" />
        </div>
      }
    >
      <StudioPageInner />
    </Suspense>
  );
}

function StudioPageInner() {
  const { requireAuth, user, loading: authLoading } = useRequireAuth();
  const { user: authUser } = useAuth();
  const { current: workspace } = useWorkspace();
  const [voices, setVoices] = useState<Voice[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [text, setText] = useState(SAMPLE_TEXT);
  const [speed, setSpeed] = useState(1.0);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [view, setView] = useState<View>("home");
  const [tool, setTool] = useState<ToolId>("speech");
  const [model, setModel] = useState<string>("sonara-0.5");
  const [language, setLanguage] = useState<string>("en");
  const [recent, setRecent] = useState<RecentItem[]>([]);
  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const searchParams = useSearchParams();

  // Load voices on mount; honor ?voice=<id> deep-link from /voices.
  useEffect(() => {
    const requested = searchParams.get("voice");
    fetchVoices()
      .then((v) => {
        setVoices(v);
        if (v.length) {
          const match = requested ? v.find((x) => x.id === requested) : undefined;
          const chosen = match ?? v[0];
          setSelected(chosen.id);
          setLanguage(chosen.language || "en");
        }
      })
      .catch((e) => setError(`Could not reach the API: ${e.message}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshBilling = useCallback(() => {
    if (authLoading || !authUser) {
      setBilling(null);
      return;
    }
    fetchBillingStatus()
      .then(setBilling)
      .catch(() => setBilling(null));
  }, [authLoading, authUser]);

  useEffect(() => {
    refreshBilling();
  }, [refreshBilling, workspace?.id]);

  useEffect(() => {
    window.addEventListener("sonara:billing-updated", refreshBilling);
    return () => {
      window.removeEventListener("sonara:billing-updated", refreshBilling);
    };
  }, [refreshBilling]);

  // Load server-side generation history when signed in.
  useEffect(() => {
    if (authLoading || !authUser) {
      return;
    }
    let active = true;
    fetchGenerations(8)
      .then(async (gens) => {
        if (!active) return;
        const voiceMap = new Map(
          (await fetchVoices().catch(() => [] as Voice[])).map((v) => [v.id, v.name])
        );
        const completedGens = gens.filter((g) => g.status === "completed");
        const items = (
          await Promise.all(
            completedGens.map(async (g) => {
              try {
                // Prefer the presigned R2 URL from the list (direct from
                // Cloudflare, no tunnel hop); fall back to the API only in
                // local mode where audio_url is a relative path.
                const url =
                  g.audio_url && g.audio_url.startsWith("http")
                    ? g.audio_url
                    : URL.createObjectURL(await fetchGenerationAudio(g.id));
                return {
                  id: g.id,
                  text: g.text,
                  voice: voiceMap.get(g.voice_id) || g.voice_id,
                  url,
                  backgroundUrl: cardBackgroundImageUrl(g.card_background_id) || undefined,
                  ts: Date.parse(g.created_at) || Date.now(),
                } as RecentItem;
              } catch {
                return null;
              }
            })
          )
        ).filter((item): item is RecentItem => item !== null);
        if (active && items.length) {
          setRecent((prev) => {
            // Prefer server history; keep any fresher local blobs at front
            const ids = new Set(items.map((i) => i.id));
            const localOnly = prev.filter((p) => !ids.has(p.id));
            return [...localOnly, ...items].slice(0, 8);
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authUser, authLoading]);

  // Generate, recent-tile replay, and download are all gated behind
  // signup. requireAuth(fn) returns an async function that only
  // calls fn if the user is signed in (and routes to /login with a
  // ?next= param if not).
  const gatedGenerate = requireAuth(doGenerate);
  const gatedPlayRecent = requireAuth(playRecent);

  async function doGenerate() {
    if (!text.trim() || !selected) return;
    setLoading(true);
    setProgress(0);
    setError(null);
    setAudioUrl(null);
    try {
      const result = await generateSpeech(text, selected, speed, (p) =>
        setProgress(p),
        model
      );
      const blob = result.blob;
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);
      setRecent((prev) =>
        [
          {
            id: result.generationId || `${Date.now()}`,
            text: text.trim(),
            voice: voices.find((v) => v.id === selected)?.name || selected,
            url,
            backgroundUrl: cardBackgroundImageUrl(result.cardBackgroundId) || undefined,
            ts: Date.now(),
          },
          ...prev,
        ].slice(0, 8)
      );
      // Refresh plan + token usage immediately after a successful generation.
      fetchBillingStatus()
        .then((next) => {
          setBilling(next);
          window.dispatchEvent(new Event("sonara:billing-updated"));
        })
        .catch(() => {});
      setTimeout(() => audioRef.current?.play().catch(() => {}), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setLoading(false);
      setProgress(0);
    }
  }

  const selectedVoice = voices.find((v) => v.id === selected);

  // Build the language picker options from whatever voices are loaded.
  const languageOptions = Array.from(
    new Set(voices.map((v) => v.language || "en"))
  ).map((code) => {
    const meta = languageMeta(code);
    const firstVoice = voices.find((v) => (v.language || "en") === code);
    return {
      code,
      label: meta.label,
      country: meta.country,
      voice: firstVoice?.name ?? "",
    };
  });

  function handleLanguageChange(code: string) {
    setLanguage(code);
    const firstVoice = voices.find((v) => (v.language || "en") === code);
    if (firstVoice) setSelected(firstVoice.id);
  }

  function useTemplate(template: ScriptTemplate) {
    setText(template.script);
    if (template.voice_id && voices.some((voice) => voice.id === template.voice_id)) {
      const matched = voices.find((voice) => voice.id === template.voice_id);
      setSelected(template.voice_id);
      setLanguage(matched?.language || language);
    }
    setTool("speech");
  }

  function playRecent(item: RecentItem) {
    setAudioUrl(item.url);
    setText(item.text);
    setTimeout(() => audioRef.current?.play().catch(() => {}), 100);
  }

  // Programmatic download: the bar's <button> is gated, so the click
  // arrives here only after auth passes. Build a transient anchor
  // and click it to trigger the browser's save dialog.
  function triggerDownload() {
    if (!audioUrl) return;
    const a = document.createElement("a");
    a.href = audioUrl;
    a.download = `sonara_${selected}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
  const gatedDownload = requireAuth(triggerDownload);

  function seekTo(fraction: number) {
    const a = audioRef.current;
    if (!a || !a.duration) return;
    a.currentTime = Math.max(0, Math.min(1, fraction)) * a.duration;
  }

  const featuredVoices = voices.slice(0, 4);
  const firstName =
    authUser?.name?.split(" ")[0] || authUser?.email?.split("@")[0] || "Creator";

  return (
    <>
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-5">
        {view === "home" && (
          <div className="space-y-4">
            <section className="flex flex-col gap-3 border-b border-[var(--color-line)] pb-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-semibold text-[var(--color-ink)]">
                    Home
                  </h1>
                  <span className="rounded-md bg-[var(--color-cream-deep)] px-2 py-0.5 text-xs text-[var(--color-ink-muted)]">
                    {firstName}
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-[var(--color-ink-muted)]">
                  Create and manage voice work from one place.
                </p>
              </div>
              {tool === "speech" && <UsageMeter billing={billing} />}
            </section>

            <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_304px]">
              <ComposerCard tool={tool} onToolChange={setTool} error={error}>
                {tool === "speech" && (
                  <SpeechTool
                    text={text}
                    onTextChange={setText}
                    voices={voices}
                    selectedVoice={selectedVoice}
                    onSelectedChange={setSelected}
                    speed={speed}
                    onSpeedChange={setSpeed}
                    model={model}
                    onModelChange={setModel}
                    loading={loading}
                    onGenerate={gatedGenerate}
                  />
                )}
                {tool === "changer" && (
                  <VoiceChangerTool selectedVoice={selectedVoice} />
                )}
                {tool === "isolator" && <VoiceIsolatorTool />}
              </ComposerCard>

              <aside className="space-y-3">
                {featuredVoices.length > 0 && (
                  <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="text-[13px] font-semibold text-[var(--color-ink)]">
                        Voices
                      </h2>
                      <button
                        type="button"
                        onClick={() => setView("voice")}
                        className="text-xs font-medium text-[var(--color-ink-soft)] hover:text-[var(--color-ink)]"
                      >
                        Browse
                      </button>
                    </div>
                    <div className="space-y-2">
                      {featuredVoices.map((voice) => (
                        <button
                          type="button"
                          key={voice.id}
                          onClick={() => {
                            setSelected(voice.id);
                            setTool("speech");
                          }}
                          className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors hover:bg-[var(--color-cream)] ${
                            selected === voice.id
                              ? "border-[var(--color-ink)]"
                              : "border-[var(--color-line)]"
                          }`}
                        >
                          <VoiceAvatar
                            name={voice.name}
                            icon={voice.avatar_icon}
                            palette={voice.avatar_palette}
                            imageUrl={voice.avatar_image_url}
                            verified={voice.verified}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate text-sm font-medium text-[var(--color-ink)]">
                                {voice.name}
                              </span>
                              {voice.voice_type && (
                                <span className="shrink-0 rounded-full bg-[var(--color-cream)] px-1.5 py-0.5 text-[10px] text-[var(--color-ink-soft)]">
                                  {voice.voice_type}
                                </span>
                              )}
                            </div>
                            <div className="truncate text-xs text-[var(--color-ink-muted)]">
                              {voice.accent || voice.language}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </aside>
            </section>

            <PromoBanner />

            <TemplatesRow
              onUse={useTemplate}
            />

            {tool === "speech" && recent.length > 0 && (
              <RecentGenerations items={recent} onSelect={gatedPlayRecent} />
            )}
          </div>
        )}

        {view === "voice" && (
          <StudioVoiceLibrary
            voices={voices}
            selectedId={selected}
            onSelect={(v) => {
              setSelected(v.id);
              setView("home");
            }}
          />
        )}

        {view === "templates" && (
          <EmptyCard
            icon="layers-outline"
            title="Templates"
            description="Pre-built scripts for podcasts, ads, audiobooks, and more — coming soon."
          />
        )}

        {view === "assets" && (
          <EmptyCard
            icon="folder-open-outline"
            title="Your Assets"
            description="Generated audio files will appear here for download and reuse."
          />
        )}
      </div>

      {tool === "speech" && audioUrl && (
        <AudioPlayerBar
          audioRef={audioRef}
          audioUrl={audioUrl}
          playing={playing}
          currentTime={currentTime}
          duration={duration}
          text={text}
          voiceName={selectedVoice?.name || "Sonara"}
          downloadName={`sonara_${selected}.wav`}
          language={language}
          onLanguageChange={handleLanguageChange}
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
    </>
  );
}
