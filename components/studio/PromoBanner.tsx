"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IonIcon } from "../IonIcon";
import { apiAssetUrl, fetchPromo, type PromoCardConfig } from "@/lib/api";
import {
  DEFAULT_PROMO_BULLETS,
  DEFAULT_PROMO_CTA_HREF,
  DEFAULT_PROMO_CTA_LABEL,
  DEFAULT_PROMO_CTAS,
  DEFAULT_PROMO_ORB_DESIGN,
  DEFAULT_PROMO_ORB_PALETTE,
  DEFAULT_PROMO_SUBTITLE,
  DEFAULT_PROMO_TITLE,
  promoOrbBackground,
} from "@/lib/promo-card";

/**
 * PromoBanner — the studio-home feature strip. The signature sphere plays a
 * spoken sample and **deforms in real time to the speech**: while playing, the
 * Web Audio API's analyser drives the blob's scale + border-radius from the
 * live amplitude; idle, it falls back to the CSS fluid morph. Audio (and
 * optional title/eyebrow) are admin-configurable from /admin/promo-card. Audio
 * is served from Sonara_Backend/promo_speeches, with a bundled fallback.
 */
const DEFAULT_AUDIO = "/Sonara_Spoken.mp3";
const SLIDE_INTERVAL_MS = 7000;

const DEFAULT_CARD: PromoCardConfig = {
  id: "promo-1",
  speech_id: "",
  audio_url: DEFAULT_AUDIO,
  title: DEFAULT_PROMO_TITLE,
  subtitle: DEFAULT_PROMO_SUBTITLE,
  bullets: DEFAULT_PROMO_BULLETS,
  cta_label: DEFAULT_PROMO_CTA_LABEL,
  cta_href: DEFAULT_PROMO_CTA_HREF,
  ctas: [...DEFAULT_PROMO_CTAS],
  orb_palette: DEFAULT_PROMO_ORB_PALETTE,
  orb_design: DEFAULT_PROMO_ORB_DESIGN,
  active: true,
  sort_order: 0,
};

export function PromoBanner() {
  const [cards, setCards] = useState<PromoCardConfig[]>([DEFAULT_CARD]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobRef = useRef<HTMLSpanElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const dataRef = useRef<Uint8Array | null>(null);
  const rafRef = useRef<number | null>(null);
  const envRef = useRef(0); // smoothed loudness envelope (fast attack, slow release)
  const activeCard = cards[activeIndex] ?? DEFAULT_CARD;
  const audioUrl =
    apiAssetUrl(activeCard.audio_url) || activeCard.audio_url || DEFAULT_AUDIO;
  const activeCtas = activeCard.ctas?.length
    ? activeCard.ctas
    : [
        {
          label: activeCard.cta_label || DEFAULT_PROMO_CTA_LABEL,
          href: activeCard.cta_href || DEFAULT_PROMO_CTA_HREF,
        },
      ];

  useEffect(() => {
    let active = true;
    fetchPromo()
      .then((p) => {
        if (!active) return;
        const nextCards =
          Array.isArray(p.cards) && p.cards.length
            ? p.cards
            : [{ ...DEFAULT_CARD, ...p }];
        setCards(
          nextCards.map((card, index) => ({
            ...DEFAULT_CARD,
            ...card,
            id: card.id || `promo-${index + 1}`,
            sort_order: card.sort_order ?? index,
          }))
        );
        setActiveIndex(0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (cards.length <= 1 || playing) return;
    const id = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % cards.length);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [cards.length, playing]);

  // Tear down the RAF loop on unmount.
  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  function ensureAnalyser() {
    const el = audioRef.current;
    if (!el || sourceRef.current) return;
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(el);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      // Low smoothing so the blob tracks syllables (our own envelope smooths it).
      analyser.smoothingTimeConstant = 0.5;
      source.connect(analyser);
      analyser.connect(ctx.destination);
      ctxRef.current = ctx;
      analyserRef.current = analyser;
      sourceRef.current = source;
      dataRef.current = new Uint8Array(analyser.frequencyBinCount);
    } catch {
      // Web Audio unavailable / cross-origin taint — sphere still plays, just
      // without the reactive deform.
    }
  }

  function react() {
    const analyser = analyserRef.current;
    const data = dataRef.current;
    const blob = blobRef.current;
    if (analyser && data && blob) {
      // Time-domain RMS follows speech loudness (syllables) better than
      // averaged spectrum.
      analyser.getByteTimeDomainData(data);
      let sumSq = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / data.length); // ~0..1
      const level = Math.min(1, rms * 3.4); // gain up (speech RMS is small)

      // Envelope follower: snap up on peaks, ease down after — reads as
      // "matching" the voice.
      const env = envRef.current;
      envRef.current =
        level > env ? env + (level - env) * 0.6 : env + (level - env) * 0.14;
      const e = envRef.current;

      const t = performance.now() / 1000;
      // Breathe in when quiet (~0.78), push out on peaks (~1.4) — stays within
      // the card so it doesn't clip.
      const scale = 0.78 + e * 0.62;
      // Border-radius deformation swells hard with loudness.
      const amp = 10 + e * 78;
      const r = (phase: number) =>
        Math.round(50 + Math.sin(t * 3.4 + phase) * amp * 0.5);
      blob.style.transform = `scale(${scale.toFixed(3)})`;
      blob.style.borderRadius =
        `${r(0)}% ${r(1.6)}% ${r(3.1)}% ${r(4.7)}% / ` +
        `${r(0.8)}% ${r(2.3)}% ${r(3.9)}% ${r(5.5)}%`;
    }
    rafRef.current = requestAnimationFrame(react);
  }

  async function toggle() {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      ensureAnalyser();
      if (ctxRef.current?.state === "suspended") {
        await ctxRef.current.resume().catch(() => {});
      }
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }

  function startReacting() {
    setPlaying(true);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(react);
  }

  function stopReacting() {
    setPlaying(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    envRef.current = 0;
    // Hand control back to the CSS morph.
    const blob = blobRef.current;
    if (blob) {
      blob.style.transform = "";
      blob.style.borderRadius = "";
    }
  }

  return (
    <section className="relative overflow-hidden rounded-[var(--radius-card-lg)] bg-[var(--color-warm-taupe)] p-6 md:p-8">

      <div className="relative z-10 grid items-center gap-6 md:grid-cols-[1fr_auto]">
        <div className="max-w-lg">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-smoke)]">
            {activeCard.subtitle}
          </span>
          <h2 className="mt-1.5 font-display text-3xl text-[var(--color-ink)] md:text-[36px]">
            {activeCard.title}
          </h2>
          <ul className="mt-4 space-y-1.5 text-[13px] text-[var(--color-graphite)]">
            {(activeCard.bullets?.length
              ? activeCard.bullets
              : DEFAULT_PROMO_BULLETS
            ).map((line) => (
              <li key={line} className="flex items-center gap-2">
                <IonIcon
                  name="checkmark-circle"
                  size={15}
                  className="text-[var(--color-ink)]"
                />
                {line}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            {activeCtas.map((cta, index) => (
              <Link
                key={`${cta.href}-${index}`}
                href={cta.href || DEFAULT_PROMO_CTA_HREF}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition-opacity hover:opacity-90 ${
                  index === 0
                    ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                    : "border border-[var(--color-stone)] bg-white/70 text-[var(--color-ink)]"
                }`}
              >
                {cta.label || DEFAULT_PROMO_CTA_LABEL}
                <IonIcon name="arrow-forward-outline" size={15} />
              </Link>
            ))}
          </div>
          {cards.length > 1 && (
            <div className="mt-5 flex gap-1.5" aria-label="Promo slides">
              {cards.map((card, index) => (
                <button
                  key={card.id}
                  type="button"
                  aria-label={`Show promo card ${index + 1}`}
                  onClick={() => setActiveIndex(index)}
                  className={`h-1.5 rounded-full transition-all ${
                    index === activeIndex
                      ? "w-6 bg-[var(--color-ink)]"
                      : "w-1.5 bg-[var(--color-stone)]"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Audio sphere — deforms to the speech while playing */}
        <div className="hidden justify-self-end md:block">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause sample" : "Play sample"}
            aria-pressed={playing}
            className="group relative flex h-40 w-40 items-center justify-center"
          >
            <span
              ref={blobRef}
              className={`absolute inset-0 rounded-full will-change-transform ${
                playing ? "" : "fluid-blob-1"
              }`}
              style={{
                background: promoOrbBackground(
                  activeCard.orb_palette,
                  activeCard.orb_design
                ),
              }}
            />
            <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-eggshell)] text-[var(--color-ink)] shadow-[var(--shadow-lift)]">
              <IonIcon name={playing ? "pause" : "play"} size={20} />
            </span>
          </button>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={audioUrl}
        preload="none"
        crossOrigin="anonymous"
        onPlay={startReacting}
        onPause={stopReacting}
        onEnded={stopReacting}
      />
    </section>
  );
}
