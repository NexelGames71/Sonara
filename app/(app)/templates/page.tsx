"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { IonIcon } from "@/components/IonIcon";
import { apiAssetUrl, fetchTemplates, type ScriptTemplate } from "@/lib/api";

const FALLBACK: ScriptTemplate[] = [
  { id: "podcast", title: "Podcast intro", blurb: "Warm open for an episode", icon: "mic-outline", from_color: "#0447ff", to_color: "#7c3aed", image_url: null, voice_id: null, sort_order: 0,
    script: "Welcome back to the show. I'm your host, and today we're diving into something I've been excited to talk about for weeks. Grab a coffee, settle in, and let's get started." },
  { id: "ad", title: "Product ad", blurb: "Punchy 15-second spot", icon: "megaphone-outline", from_color: "#ff4704", to_color: "#ff9800", image_url: null, voice_id: null, sort_order: 1,
    script: "Meet the tool that gives you back your time. Fast, simple, and built for the way you work. Try it free today — no credit card, no catch. Just results." },
  { id: "audiobook", title: "Audiobook chapter", blurb: "Measured narration", icon: "book-outline", from_color: "#0f766e", to_color: "#22c55e", image_url: null, voice_id: null, sort_order: 2,
    script: "Chapter one. The town had a way of holding its breath before a storm — shutters drawn, streets emptied, the whole world waiting for the first drop of rain." },
  { id: "explainer", title: "Explainer", blurb: "Clear, friendly walkthrough", icon: "bulb-outline", from_color: "#2563eb", to_color: "#06b6d4", image_url: null, voice_id: null, sort_order: 3,
    script: "Here's how it works in three quick steps. First, connect your account. Next, choose what you want to automate. Finally, hit go — and let it run in the background." },
  { id: "meditation", title: "Meditation", blurb: "Calm, unhurried guide", icon: "leaf-outline", from_color: "#7c3aed", to_color: "#ec4899", image_url: null, voice_id: null, sort_order: 4,
    script: "Find a comfortable position, and gently close your eyes. Take a slow breath in… and let it go. With every exhale, allow your shoulders to soften and your mind to settle." },
  { id: "ivr", title: "IVR greeting", blurb: "Professional phone menu", icon: "call-outline", from_color: "#334155", to_color: "#0ea5e9", image_url: null, voice_id: null, sort_order: 5,
    script: "Thank you for calling. Your call is important to us. For sales, press one. For support, press two. To speak with an operator, please stay on the line." },
];

/** Templates — pre-built scripts. Selecting one opens it in the TTS editor. */
export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<ScriptTemplate[]>(FALLBACK);

  useEffect(() => {
    fetchTemplates()
      .then((t) => t.length && setTemplates(t))
      .catch(() => {
        /* keep fallback */
      });
  }, []);

  function use(t: ScriptTemplate) {
    router.push(`/text-to-speech?template=${encodeURIComponent(t.id)}`);
  }

  return (
    <div className="mx-auto max-w-6xl">
      <header className="mb-6">
        <h1 className="font-display text-3xl text-[var(--color-ink)]">Templates</h1>
        <p className="mt-1 text-sm text-[var(--color-smoke)]">
          Pre-built scripts for podcasts, ads, audiobooks, and more. Pick one to open it in the editor.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((t) => (
          <button
            key={t.id}
            onClick={() => use(t)}
            className="group overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] text-left transition-colors hover:border-[var(--color-ink)]"
          >
            <div
              className="relative flex h-24 items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${t.from_color}, ${t.to_color})` }}
            >
              {t.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={apiAssetUrl(t.image_url)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />
              ) : null}
              <IonIcon name={t.icon || "document-text-outline"} size={26} className="relative text-white" />
            </div>
            <div className="p-4">
              <div className="text-sm font-semibold text-[var(--color-ink)]">{t.title}</div>
              <div className="mt-0.5 text-[12px] text-[var(--color-smoke)]">{t.blurb}</div>
              <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-[var(--color-graphite)]">
                {t.script}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-ink)] opacity-0 transition-opacity group-hover:opacity-100">
                Use template
                <IonIcon name="arrow-forward-outline" size={13} />
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
