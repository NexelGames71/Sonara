"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchVoices,
  fetchHighlights,
  fetchFavoriteVoiceIds,
  previewUrl,
  trackPageEvent,
  type Voice,
  type Highlight,
} from "@/lib/api";
import { languageMeta, type SortMode } from "@/lib/voiceMeta";
import {
  availableCategories,
  applyCategory,
  CATEGORIES,
  type CategoryId,
} from "@/lib/voiceCategories";
import { VoicesHeader } from "@/components/voices/VoicesHeader";
import { CategoryStrip } from "@/components/voices/CategoryStrip";
import { FeaturedRow } from "@/components/voices/FeaturedRow";
import {
  LibraryFilterBar,
  type GenderFilter,
} from "@/components/voices/LibraryFilterBar";
import { VoiceGrid } from "@/components/voices/VoiceGrid";
import { LibrarySkeleton } from "@/components/voices/LibrarySkeleton";
import { ErrorBanner } from "@/components/voices/ErrorBanner";
import { EmptyResults } from "@/components/voices/EmptyResults";
import { FeaturedVoiceRow } from "@/components/FeaturedVoiceRow";
import { AudioPlayerBar } from "@/components/audio/AudioPlayerBar";

export default function VoicesLibraryPage() {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<string>("all");
  const [gender, setGender] = useState<GenderFilter>("all");
  const [activeTags, setActiveTags] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<SortMode>("az");
  const [category, setCategory] = useState<CategoryId>("all");
  const [previewVoiceId, setPreviewVoiceId] = useState<string | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const [previewLanguage, setPreviewLanguage] = useState("en");
  const [previewPlaying, setPreviewPlaying] = useState(false);
  const [previewCurrentTime, setPreviewCurrentTime] = useState(0);
  const [previewDuration, setPreviewDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      fetchVoices(),
      fetchHighlights().catch(() => [] as Highlight[]),
      fetchFavoriteVoiceIds().catch(() => [] as string[]),
    ])
      .then(([v, h, f]) => {
        if (!active) return;
        setVoices(v);
        setHighlights(h);
        setFavoriteIds(new Set(f));
        setError(null);
      })
      .catch((e) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : "Could not load voices");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const highlightVoices = useMemo(() => {
    const ids = highlights
      .filter((h) => h.type === "featured_voice" && h.target_id)
      .map((h) => h.target_id as string);
    const byId = new Map(voices.map((v) => [v.id, v]));
    return ids.map((id) => byId.get(id)).filter(Boolean) as Voice[];
  }, [highlights, voices]);

  const { languages, tags } = useMemo(() => {
    const langs = new Set<string>();
    const tagSet = new Set<string>();
    for (const v of voices) {
      if (v.language) langs.add(v.language);
      for (const t of v.tags) tagSet.add(t);
    }
    return {
      languages: Array.from(langs).sort((a, b) =>
        languageMeta(a).label.localeCompare(languageMeta(b).label)
      ),
      tags: Array.from(tagSet).sort(),
    };
  }, [voices]);

  const categories = useMemo(() => availableCategories(voices), [voices]);
  const selectedPreviewVoice = useMemo(
    () => voices.find((v) => v.id === previewVoiceId) || null,
    [previewVoiceId, voices]
  );

  const previewLanguageOptions = useMemo(
    () =>
      Array.from(new Set(voices.map((v) => v.language || "en"))).map((code) => {
        const meta = languageMeta(code);
        const firstVoice = voices.find((v) => (v.language || "en") === code);
        return {
          code,
          label: meta.label,
          country: meta.country,
          voice: firstVoice?.name ?? "",
        };
      }),
    [voices]
  );

  useEffect(() => {
    if (category !== "all" && !categories.some((c) => c.id === category)) {
      setCategory("all");
    }
  }, [categories, category]);

  useEffect(() => {
    if (previewVoiceId && !voices.some((v) => v.id === previewVoiceId)) {
      audioRef.current?.pause();
      setPreviewVoiceId(null);
      setPreviewAudioUrl(null);
      setPreviewPlaying(false);
      setPreviewCurrentTime(0);
      setPreviewDuration(0);
    }
  }, [previewVoiceId, voices]);

  const categoryFiltered = useMemo(
    () => applyCategory(voices, category),
    [voices, category]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = categoryFiltered.filter((v) => {
      if (language !== "all" && (v.language || "en") !== language) return false;
      if (gender !== "all" && v.gender !== gender) return false;
      if (activeTags.size > 0) {
        const vTags = new Set(v.tags);
        for (const t of activeTags) {
          if (!vTags.has(t)) return false;
        }
      }
      if (q) {
        const hay = `${v.name} ${v.description} ${v.accent} ${v.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    out.sort((a, b) => {
      if (sort === "az") return a.name.localeCompare(b.name);
      return b.name.localeCompare(a.name);
    });
    return out;
  }, [categoryFiltered, query, language, gender, activeTags, sort]);

  const totalCount = voices.length;
  const shownCount = filtered.length;
  const activeCategory = CATEGORIES.find((c) => c.id === category)!;
  const isFeatured = activeCategory.featured === true;
  const filtersActive =
    category !== "all" ||
    language !== "all" ||
    gender !== "all" ||
    activeTags.size > 0 ||
    query.trim().length > 0;

  function toggleTag(t: string) {
    setActiveTags((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  }

  function clearAll() {
    setQuery("");
    setLanguage("all");
    setGender("all");
    setActiveTags(new Set());
    setCategory("all");
  }

  function handleFavoriteChange(voiceId: string, favorite: boolean) {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (favorite) next.add(voiceId);
      else next.delete(voiceId);
      return next;
    });
  }

  function playVoicePreview(voice: Voice) {
    if (!voice.has_preview) return;
    const sameVoice = previewVoiceId === voice.id;
    if (sameVoice && previewPlaying) {
      audioRef.current?.pause();
      return;
    }

    if (!sameVoice) {
      setPreviewCurrentTime(0);
      setPreviewDuration(0);
    }
    setPreviewVoiceId(voice.id);
    setPreviewAudioUrl(previewUrl(voice.id));
    setPreviewLanguage(voice.language || "en");
    trackPageEvent({
      path: typeof window !== "undefined" ? window.location.pathname : "/voices",
      event_type: "voice_preview",
      voice_id: voice.id,
    }).catch(() => {});

    window.setTimeout(() => {
      audioRef.current?.play().catch(() => setPreviewPlaying(false));
    }, 80);
  }

  function handlePreviewLanguageChange(code: string) {
    setPreviewLanguage(code);
    const nextVoice = voices.find(
      (v) => v.has_preview && (v.language || "en") === code
    );
    if (nextVoice) playVoicePreview(nextVoice);
  }

  function seekPreview(fraction: number) {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    audio.currentTime = Math.max(0, Math.min(1, fraction)) * audio.duration;
  }

  return (
    <div className={`mx-auto max-w-6xl ${previewAudioUrl ? "pb-24" : ""}`}>
      <VoicesHeader
        countText={
          loading
            ? "Loading voices…"
            : `${shownCount} of ${totalCount} ${totalCount === 1 ? "voice" : "voices"}`
        }
      />

      {!loading && !error && highlightVoices.length > 0 && category === "all" && (
        <section className="mb-8">
          <h2 className="mb-3 font-display text-xl text-[var(--color-ink)]">
            Featured
          </h2>
          <FeaturedVoiceRow
            voices={highlightVoices}
            previewingId={previewPlaying ? previewVoiceId : null}
            onPreview={playVoicePreview}
          />
        </section>
      )}

      <CategoryStrip
        categories={categories}
        activeId={category}
        onSelect={setCategory}
      />

      {!loading && !error && isFeatured && (
        <FeaturedRow
          category={activeCategory}
          voices={categoryFiltered}
          previewingId={previewPlaying ? previewVoiceId : null}
          onPreview={playVoicePreview}
        />
      )}

      <LibraryFilterBar
        query={query}
        onQueryChange={setQuery}
        language={language}
        onLanguageChange={setLanguage}
        languages={languages}
        gender={gender}
        onGenderChange={setGender}
        sort={sort}
        onSortChange={setSort}
        tags={tags}
        activeTags={activeTags}
        onToggleTag={toggleTag}
        filtersActive={filtersActive}
        onClearAll={clearAll}
      />

      {loading && <LibrarySkeleton />}

      {!loading && error && <ErrorBanner message={error} />}

      {!loading && !error && filtered.length === 0 && (
        <EmptyResults onClear={clearAll} />
      )}

      {!loading && !error && filtered.length > 0 && (
        <VoiceGrid
          voices={filtered}
          categoryLabel={activeCategory.label}
          isFeaturedCategory={isFeatured}
          favoriteIds={favoriteIds}
          onFavoriteChange={handleFavoriteChange}
          previewingId={previewPlaying ? previewVoiceId : null}
          onPreview={playVoicePreview}
        />
      )}

      {previewAudioUrl && selectedPreviewVoice && (
        <AudioPlayerBar
          audioRef={audioRef}
          audioUrl={previewAudioUrl}
          playing={previewPlaying}
          currentTime={previewCurrentTime}
          duration={previewDuration}
          text={`${selectedPreviewVoice.name} preview`}
          voiceName={selectedPreviewVoice.voice_type || "Sonara voice"}
          downloadName={`${selectedPreviewVoice.id}_preview.mp3`}
          language={previewLanguage}
          onLanguageChange={handlePreviewLanguageChange}
          languageOptions={previewLanguageOptions}
          onSeek={seekPreview}
          onPlay={() => setPreviewPlaying(true)}
          onPause={() => setPreviewPlaying(false)}
          onEnded={() => setPreviewPlaying(false)}
          onTimeUpdate={setPreviewCurrentTime}
          onLoadedMetadata={setPreviewDuration}
        />
      )}
    </div>
  );
}
