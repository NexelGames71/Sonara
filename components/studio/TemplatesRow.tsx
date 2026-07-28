"use client";

import { useEffect, useState } from "react";
import { IonIcon } from "../IonIcon";
import { apiAssetUrl, fetchTemplates, type ScriptTemplate } from "@/lib/api";

const FALLBACK_TEMPLATES: ScriptTemplate[] = [
  {
    id: "podcast",
    title: "Podcast intro",
    blurb: "Warm open for an episode",
    icon: "mic-outline",
    from_color: "#0447ff",
    to_color: "#7c3aed",
    image_url: null,
    voice_id: null,
    script:
      "Welcome back to the show. I'm your host, and today we're diving into something I've been excited to talk about for weeks. Grab a coffee, settle in, and let's get started.",
    sort_order: 0,
  },
  {
    id: "ad",
    title: "Product ad",
    blurb: "Punchy 15-second spot",
    icon: "megaphone-outline",
    from_color: "#ff4704",
    to_color: "#ff9800",
    image_url: null,
    voice_id: null,
    script:
      "Meet the tool that gives you back your time. Fast, simple, and built for the way you work. Try it free today - no credit card, no catch. Just results.",
    sort_order: 1,
  },
  {
    id: "audiobook",
    title: "Audiobook chapter",
    blurb: "Measured narration",
    icon: "book-outline",
    from_color: "#0f766e",
    to_color: "#22c55e",
    image_url: null,
    voice_id: null,
    script:
      "Chapter One. The morning arrived slowly, in shades of grey that softened the edges of the room. She lay still for a moment, listening to the house wake around her.",
    sort_order: 2,
  },
];

export function TemplatesRow({
  onUse,
}: {
  onUse: (template: ScriptTemplate) => void;
}) {
  const [templates, setTemplates] =
    useState<ScriptTemplate[]>(FALLBACK_TEMPLATES);

  useEffect(() => {
    let active = true;
    fetchTemplates()
      .then((rows) => {
        if (active && rows.length) setTemplates(rows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-[var(--color-ink)]">
          Templates
        </h2>
      </div>
      <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
        {templates.map((template) => (
          <TemplateCard key={template.id} template={template} onUse={onUse} />
        ))}
      </div>
    </section>
  );
}

function TemplateCard({
  template,
  onUse,
}: {
  template: ScriptTemplate;
  onUse: (template: ScriptTemplate) => void;
}) {
  const imageUrl = apiAssetUrl(template.image_url);
  return (
    <button
      type="button"
      onClick={() => onUse(template)}
      className="group w-[200px] shrink-0 overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] text-left transition-shadow hover:shadow-[var(--shadow-lift)]"
    >
      <div
        className="relative flex h-24 items-center justify-center overflow-hidden"
        style={imageUrl ? undefined : { background: "var(--color-ink)" }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-black/10" />
        <IonIcon
          name={template.icon || "mic-outline"}
          size={30}
          className="relative z-10 text-white drop-shadow"
        />
      </div>
      <div className="p-3">
        <div className="text-[13px] font-semibold text-[var(--color-ink)]">
          {template.title}
        </div>
        <div className="mt-0.5 text-[11px] text-[var(--color-smoke)]">
          {template.blurb}
        </div>
      </div>
    </button>
  );
}
