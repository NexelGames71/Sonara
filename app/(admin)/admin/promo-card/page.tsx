"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  adminAssetUrl,
  adminGetPromoCard,
  adminSavePromoCard,
  type AdminPromoCardConfig,
  type AdminPromoSpeech,
} from "@/lib/admin-api";
import { IonIcon } from "@/components/IonIcon";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";
import {
  DEFAULT_PROMO_BULLETS,
  DEFAULT_PROMO_CTA_HREF,
  DEFAULT_PROMO_CTA_LABEL,
  DEFAULT_PROMO_CTAS,
  DEFAULT_PROMO_ORB_DESIGN,
  DEFAULT_PROMO_ORB_PALETTE,
  DEFAULT_PROMO_SUBTITLE,
  DEFAULT_PROMO_TITLE,
  PROMO_CTA_ROUTES,
  PROMO_ORB_DESIGNS,
  generatePromoOrb,
  normalizePromoOrbPalette,
  promoOrbBackground,
} from "@/lib/promo-card";

function createDefaultCard(index: number): AdminPromoCardConfig {
  return {
    id: `promo-${Date.now()}-${index + 1}`,
    speech_id: "",
    title: DEFAULT_PROMO_TITLE,
    subtitle: DEFAULT_PROMO_SUBTITLE,
    bullets: DEFAULT_PROMO_BULLETS,
    cta_label: DEFAULT_PROMO_CTA_LABEL,
    cta_href: DEFAULT_PROMO_CTA_HREF,
    ctas: [...DEFAULT_PROMO_CTAS],
    orb_palette: DEFAULT_PROMO_ORB_PALETTE,
    orb_design: DEFAULT_PROMO_ORB_DESIGN,
    active: true,
    sort_order: index,
  };
}

function routeLabel(href: string) {
  return (
    PROMO_CTA_ROUTES.find((route) => route.href === href)?.label ??
    DEFAULT_PROMO_CTA_LABEL
  );
}

function normalizeCtas(card: Partial<AdminPromoCardConfig>) {
  const rawCtas =
    card.ctas?.length
      ? card.ctas
      : [
          {
            label: card.cta_label || DEFAULT_PROMO_CTA_LABEL,
            href: card.cta_href || DEFAULT_PROMO_CTA_HREF,
          },
        ];
  const normalized = rawCtas
    .map((cta) => {
      const href = PROMO_CTA_ROUTES.some((route) => route.href === cta.href)
        ? cta.href
        : DEFAULT_PROMO_CTA_HREF;
      return {
        label: cta.label?.trim() || routeLabel(href),
        href,
      };
    })
    .filter((cta) => cta.label && cta.href)
    .slice(0, 4);
  return normalized.length ? normalized : [...DEFAULT_PROMO_CTAS];
}

function normalizeCard(
  card: Partial<AdminPromoCardConfig>,
  index: number
): AdminPromoCardConfig {
  const ctas = normalizeCtas(card);
  return {
    ...createDefaultCard(index),
    ...card,
    id: card.id || `promo-${index + 1}`,
    bullets: card.bullets?.length ? card.bullets : DEFAULT_PROMO_BULLETS,
    cta_label: ctas[0]?.label ?? DEFAULT_PROMO_CTA_LABEL,
    cta_href: ctas[0]?.href ?? DEFAULT_PROMO_CTA_HREF,
    ctas,
    orb_palette: normalizePromoOrbPalette(card.orb_palette),
    active: card.active ?? true,
    sort_order: card.sort_order ?? index,
  };
}

function formatBytes(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let size = value;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

export default function AdminPromoCardPage() {
  const [speeches, setSpeeches] = useState<AdminPromoSpeech[]>([]);
  const [cards, setCards] = useState<AdminPromoCardConfig[]>([
    createDefaultCard(0),
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = cards[selectedIndex] ?? cards[0] ?? createDefaultCard(0);
  const selectedSpeech = useMemo(
    () => speeches.find((speech) => speech.id === current.speech_id) || null,
    [speeches, current.speech_id]
  );
  const previewAudioUrl = selectedSpeech
    ? adminAssetUrl(selectedSpeech.audio_url)
    : "";
  const bullets = current.bullets.length
    ? current.bullets
    : DEFAULT_PROMO_BULLETS;
  const activeCount = cards.filter((card) => card.active).length;
  const editableCtas = current.ctas.length ? current.ctas : DEFAULT_PROMO_CTAS;

  const [dirty, setDirty] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await adminGetPromoCard();
        setSpeeches(data.speeches);
        const loadedCards = (data.cards?.length ? data.cards : [data.config]).map(
          normalizeCard
        );
        setCards(loadedCards.length ? loadedCards : [createDefaultCard(0)]);
        setSelectedIndex(0);
        setDirty(false);
        setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  useAdminAutoRefresh(() => {
    if (!saving && !dirty) void load(true);
  });

  function updateCurrent(patch: Partial<AdminPromoCardConfig>) {
    setDirty(true);
    setCards((prev) =>
      prev.map((card, index) =>
        index === selectedIndex ? { ...card, ...patch } : card
      )
    );
  }

  function updateBullet(index: number, value: string) {
    updateCurrent({
      bullets: current.bullets.map((item, itemIndex) =>
        itemIndex === index ? value : item
      ),
    });
  }

  function updateOrbColor(index: number, color: string) {
    const next = normalizePromoOrbPalette(current.orb_palette);
    next[index] = color;
    updateCurrent({ orb_palette: next });
  }

  function applyCtas(ctas: AdminPromoCardConfig["ctas"]) {
    const next = ctas.length ? ctas.slice(0, 4) : [...DEFAULT_PROMO_CTAS];
    const primary = normalizeCtas({ ctas: next })[0];
    updateCurrent({
      ctas: next,
      cta_label: primary?.label ?? DEFAULT_PROMO_CTA_LABEL,
      cta_href: primary?.href ?? DEFAULT_PROMO_CTA_HREF,
    });
  }

  function updateCta(
    index: number,
    patch: Partial<AdminPromoCardConfig["ctas"][number]>
  ) {
    const next = [...editableCtas];
    const currentCta = next[index] ?? {
      label: DEFAULT_PROMO_CTA_LABEL,
      href: DEFAULT_PROMO_CTA_HREF,
    };
    next[index] = { ...currentCta, ...patch };
    applyCtas(next);
  }

  function updateCtaHref(index: number, href: string) {
    updateCta(index, { href, label: routeLabel(href) });
  }

  function addCta() {
    const next = [...editableCtas];
    if (next.length >= 4) return;
    next.push({
      label: routeLabel(DEFAULT_PROMO_CTA_HREF),
      href: DEFAULT_PROMO_CTA_HREF,
    });
    applyCtas(next);
  }

  function removeCta(index: number) {
    const next = editableCtas.filter((_, itemIndex) => itemIndex !== index);
    applyCtas(next);
  }

  function addCard() {
    const next = createDefaultCard(cards.length);
    setDirty(true);
    setCards((prev) => [...prev, next]);
    setSelectedIndex(cards.length);
  }

  function duplicateCard() {
    const next = {
      ...current,
      id: `promo-${Date.now()}`,
      title: `${current.title} copy`,
      sort_order: cards.length,
    };
    setDirty(true);
    setCards((prev) => [...prev, next]);
    setSelectedIndex(cards.length);
  }

  function removeCard() {
    if (cards.length <= 1) return;
    setDirty(true);
    setCards((prev) => prev.filter((_, index) => index !== selectedIndex));
    setSelectedIndex((index) => Math.max(0, Math.min(index, cards.length - 2)));
  }

  function moveCard(direction: -1 | 1) {
    const target = selectedIndex + direction;
    if (target < 0 || target >= cards.length) return;
    setDirty(true);
    setCards((prev) => {
      const next = [...prev];
      const [item] = next.splice(selectedIndex, 1);
      if (item) next.splice(target, 0, item);
      return next.map((card, index) => ({ ...card, sort_order: index }));
    });
    setSelectedIndex(target);
  }

  async function save() {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const normalized = cards.map((card, index) =>
        normalizeCard({ ...card, sort_order: index }, index)
      );
      await adminSavePromoCard({ cards: normalized });
      setCards(normalized);
      setDirty(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Promo cards</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--color-smoke)]">
            Configure the studio-home promotional card slideshow. Active cards
            rotate automatically on the website.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={addCard}
            className="rounded-full border border-[var(--color-stone)] bg-white px-4 py-2 text-sm font-medium"
          >
            Add card
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={save}
            className="rounded-full bg-[var(--color-ink)] px-4 py-2 text-sm font-medium text-[var(--color-paper)] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save slideshow"}
          </button>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      {saved && <p className="mt-4 text-sm text-[#1baf7a]">Saved.</p>}

      <section className="mt-6 rounded-[20px] border border-[var(--color-stone)] bg-white p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[var(--color-ink)]">
            Website preview
          </h2>
          <span className="rounded-full bg-[var(--color-warm-taupe)] px-2.5 py-1 text-[11px] text-[var(--color-smoke)]">
            {activeCount} active / {cards.length} total
          </span>
        </div>
        <div className="relative overflow-hidden rounded-[var(--radius-card-lg)] bg-[var(--color-warm-taupe)] p-6 md:p-8">
          <div className="relative z-10 grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div className="max-w-lg">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-smoke)]">
                {current.subtitle || DEFAULT_PROMO_SUBTITLE}
              </span>
              <h3 className="mt-1.5 font-display text-3xl text-[var(--color-ink)] md:text-[36px]">
                {current.title || DEFAULT_PROMO_TITLE}
              </h3>
              <ul className="mt-4 space-y-1.5 text-[13px] text-[var(--color-graphite)]">
                {bullets.map((line) => (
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
                {normalizeCtas(current).map((cta, index) => (
                  <span
                    key={`${cta.href}-${index}`}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium ${
                      index === 0
                        ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                        : "border border-[var(--color-stone)] bg-white/70 text-[var(--color-ink)]"
                    }`}
                  >
                    {cta.label || DEFAULT_PROMO_CTA_LABEL}
                    <IonIcon name="arrow-forward-outline" size={15} />
                  </span>
                ))}
              </div>
            </div>
            <div className="hidden justify-self-end md:block">
              <div className="group relative flex h-40 w-40 items-center justify-center">
                <span
                  className="fluid-blob-1 absolute inset-0 rounded-full"
                  style={{
                    background: promoOrbBackground(
                      current.orb_palette,
                      current.orb_design
                    ),
                  }}
                />
                <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-eggshell)] text-[var(--color-ink)] shadow-[var(--shadow-lift)]">
                  <IonIcon name="play" size={20} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)_340px]">
        <aside className="rounded-[20px] border border-[var(--color-stone)] bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Slides</h2>
            <span className="text-xs text-[var(--color-smoke)]">
              {cards.length}
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {cards.map((card, index) => (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedIndex(index)}
                className={`w-full rounded-[14px] border p-3 text-left ${
                  index === selectedIndex
                    ? "border-[var(--color-ink)] bg-[var(--color-warm-taupe)]"
                    : "border-[var(--color-stone)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold">
                    {card.title || `Promo ${index + 1}`}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      card.active
                        ? "bg-[rgba(27,175,122,0.10)] text-[#1baf7a]"
                        : "bg-[rgba(255,71,4,0.08)] text-[var(--color-ember-orange)]"
                    }`}
                  >
                    {card.active ? "Active" : "Off"}
                  </span>
                </div>
                <div className="mt-1 truncate text-xs text-[var(--color-smoke)]">
                  {card.subtitle || DEFAULT_PROMO_SUBTITLE}
                </div>
              </button>
            ))}
          </div>
        </aside>

        <section className="rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-[var(--color-ink)]">
              Card content
            </h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => moveCard(-1)}
                disabled={selectedIndex === 0}
                className="rounded-full border border-[var(--color-stone)] px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                Move up
              </button>
              <button
                type="button"
                onClick={() => moveCard(1)}
                disabled={selectedIndex === cards.length - 1}
                className="rounded-full border border-[var(--color-stone)] px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                Move down
              </button>
              <button
                type="button"
                onClick={duplicateCard}
                className="rounded-full border border-[var(--color-stone)] px-3 py-1.5 text-xs font-medium"
              >
                Duplicate
              </button>
              <button
                type="button"
                onClick={removeCard}
                disabled={cards.length <= 1}
                className="rounded-full border border-[rgba(255,71,4,0.25)] px-3 py-1.5 text-xs font-medium text-[var(--color-ember-orange)] disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-4">
            <label className="flex items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={current.active}
                onChange={(e) => updateCurrent({ active: e.target.checked })}
              />
              Active in slideshow
            </label>

            <label className="block text-xs text-[var(--color-smoke)]">
              Promo speech
              <select
                value={current.speech_id}
                disabled={loading || speeches.length === 0}
                onChange={(e) => updateCurrent({ speech_id: e.target.value })}
                className="mt-1 w-full rounded border border-[var(--color-stone)] bg-white px-3 py-2 text-sm"
              >
                {speeches.length === 0 ? (
                  <option value="">No promo speeches found</option>
                ) : (
                  speeches.map((speech) => (
                    <option key={speech.id} value={speech.id}>
                      {speech.title} ({speech.filename})
                    </option>
                  ))
                )}
              </select>
            </label>

            <label className="block text-xs text-[var(--color-smoke)]">
              Title
              <input
                type="text"
                value={current.title}
                placeholder={DEFAULT_PROMO_TITLE}
                onChange={(e) => updateCurrent({ title: e.target.value })}
                className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs text-[var(--color-smoke)]">
              Eyebrow
              <input
                type="text"
                value={current.subtitle}
                placeholder={DEFAULT_PROMO_SUBTITLE}
                onChange={(e) => updateCurrent({ subtitle: e.target.value })}
                className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
              />
            </label>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--color-smoke)]">
                  Bullet points
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateCurrent({ bullets: [...current.bullets, ""] })
                  }
                  className="text-xs font-medium underline-offset-2 hover:underline"
                >
                  Add bullet
                </button>
              </div>
              {current.bullets.map((bullet, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={bullet}
                    onChange={(e) => updateBullet(index, e.target.value)}
                    className="min-w-0 flex-1 rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
                    placeholder={`Bullet ${index + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrent({
                        bullets: current.bullets.filter(
                          (_, itemIndex) => itemIndex !== index
                        ),
                      })
                    }
                    className="rounded border border-[var(--color-stone)] px-3 py-2 text-xs font-medium"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="grid gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--color-smoke)]">
                  CTA buttons
                </span>
                <button
                  type="button"
                  onClick={addCta}
                  disabled={editableCtas.length >= 4}
                  className="text-xs font-medium underline-offset-2 hover:underline disabled:opacity-40"
                >
                  Add CTA
                </button>
              </div>
              {editableCtas.map((cta, index) => (
                <div
                  key={`${cta.href}-${index}`}
                  className="grid gap-2 rounded-[14px] border border-[var(--color-stone)] p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]"
                >
                  <label className="block text-xs text-[var(--color-smoke)]">
                    Label
                    <input
                      type="text"
                      value={cta.label}
                      placeholder={DEFAULT_PROMO_CTA_LABEL}
                      onChange={(e) => updateCta(index, { label: e.target.value })}
                      className="mt-1 w-full rounded border border-[var(--color-stone)] px-3 py-2 text-sm"
                    />
                  </label>
                  <label className="block text-xs text-[var(--color-smoke)]">
                    Destination
                    <select
                      value={cta.href}
                      onChange={(e) => updateCtaHref(index, e.target.value)}
                      className="mt-1 w-full rounded border border-[var(--color-stone)] bg-white px-3 py-2 text-sm"
                    >
                      {PROMO_CTA_ROUTES.map((route) => (
                        <option key={route.href} value={route.href}>
                          {route.label} ({route.href})
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => removeCta(index)}
                      disabled={editableCtas.length <= 1}
                      className="w-full rounded border border-[var(--color-stone)] px-3 py-2 text-xs font-medium disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-[16px] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">Orb design</h3>
                  <p className="mt-1 text-xs text-[var(--color-smoke)]">
                    Each slide can use a different animated sphere.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updateCurrent(generatePromoOrb())}
                  className="rounded-full bg-[var(--color-ink)] px-3 py-2 text-xs font-medium text-[var(--color-paper)]"
                >
                  Generate orb
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
                <label className="block text-xs text-[var(--color-smoke)]">
                  Design
                  <select
                    value={current.orb_design}
                    onChange={(e) => updateCurrent({ orb_design: e.target.value })}
                    className="mt-1 w-full rounded border border-[var(--color-stone)] bg-white px-3 py-2 text-sm"
                  >
                    {PROMO_ORB_DESIGNS.map((design) => (
                      <option key={design.id} value={design.id}>
                        {design.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-end gap-2">
                  {normalizePromoOrbPalette(current.orb_palette).map(
                    (color, index) => (
                      <label
                        key={index}
                        className="grid gap-1 text-[10px] uppercase tracking-wide text-[var(--color-smoke)]"
                      >
                        Color {index + 1}
                        <input
                          type="color"
                          value={color}
                          onChange={(e) => updateOrbColor(index, e.target.value)}
                          className="h-10 w-12 rounded border border-[var(--color-stone)] bg-white p-1"
                        />
                      </label>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <aside className="rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
          <h2 className="text-sm font-semibold">Selected speech</h2>
          {selectedSpeech ? (
            <div className="mt-4">
              <p className="text-sm font-medium">{selectedSpeech.title}</p>
              <p className="mt-1 font-mono text-[11px] text-[var(--color-ash)]">
                {selectedSpeech.filename}
              </p>
              <p className="mt-1 text-xs text-[var(--color-smoke)]">
                {formatBytes(selectedSpeech.size_bytes)}
              </p>
              <audio
                controls
                preload="none"
                src={previewAudioUrl}
                className="mt-4 w-full"
              />
            </div>
          ) : (
            <p className="mt-4 text-sm text-[var(--color-smoke)]">
              Add MP3, WAV, OGG, FLAC, or M4A files to
              <code> Sonara_Backend/promo_speeches</code>, then refresh this
              page.
            </p>
          )}

          <section className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-smoke)]">
              Detected files
            </h3>
            <div className="mt-2 max-h-[360px] overflow-auto divide-y divide-[var(--color-stone)]">
              {speeches.map((speech) => (
                <button
                  key={speech.id}
                  type="button"
                  onClick={() => updateCurrent({ speech_id: speech.id })}
                  className={`flex w-full items-center justify-between gap-4 py-3 text-left text-sm ${
                    current.speech_id === speech.id ? "font-semibold" : ""
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate">{speech.title}</span>
                    <span className="block truncate font-mono text-[11px] font-normal text-[var(--color-ash)]">
                      {speech.filename}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-normal text-[var(--color-smoke)]">
                    {formatBytes(speech.size_bytes)}
                  </span>
                </button>
              ))}
              {!loading && speeches.length === 0 && (
                <p className="py-3 text-sm text-[var(--color-smoke)]">
                  No supported promo speech files were found.
                </p>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
