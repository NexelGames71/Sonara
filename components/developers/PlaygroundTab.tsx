"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui";
import { IonIcon } from "@/components/IonIcon";
import { CodeBlock } from "./CodeBlock";
import { fetchVoices, generateSpeech, type Voice } from "@/lib/api";

const PUBLIC_API_BASE =
  process.env.NEXT_PUBLIC_PUBLIC_API_URL ?? "https://api.sonara.trynexa-ai.com/v1";
const MAX_CHARS = 1000;
const SAMPLE = "The first move is what sets everything in motion.";

/** Developers → Playground: try the Speech API in-browser and see the request. */
export function PlaygroundTab() {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [text, setText] = useState(SAMPLE);
  const [voiceId, setVoiceId] = useState("nexa");
  const [speed, setSpeed] = useState(1);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lang, setLang] = useState<"curl" | "python" | "js">("curl");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastUrl = useRef<string | null>(null);

  useEffect(() => {
    fetchVoices()
      .then((vs) => {
        setVoices(vs);
        if (vs.length && !vs.some((v) => v.id === "nexa")) setVoiceId(vs[0].id);
      })
      .catch(() => setVoices([]));
  }, []);

  // Revoke old object URLs when they change / on unmount.
  useEffect(() => {
    return () => {
      if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
    };
  }, []);

  const chars = text.length;
  const over = chars > MAX_CHARS;

  async function run() {
    if (!text.trim() || over || busy) return;
    setBusy(true);
    setError(null);
    setProgress(0);
    try {
      const { blob } = await generateSpeech(text, voiceId, speed, setProgress, "sonara-0.5");
      if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
      const url = URL.createObjectURL(blob);
      lastUrl.current = url;
      setAudioUrl(url);
      // Autoplay the result.
      setTimeout(() => audioRef.current?.play().catch(() => {}), 50);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  const snippet = useMemo(() => {
    const body = JSON.stringify({ text, voice_id: voiceId, model: "sonara-0.5", speed });
    if (lang === "python") {
      return `import requests\n\nresp = requests.post(\n    "${PUBLIC_API_BASE}/tts",\n    headers={"Authorization": "Bearer YOUR_SONARA_API_KEY"},\n    json=${pyDict({ text, voice_id: voiceId, model: "sonara-0.5", speed })},\n)\nresp.raise_for_status()\nopen("speech.wav", "wb").write(resp.content)`;
    }
    if (lang === "js") {
      return `const res = await fetch("${PUBLIC_API_BASE}/tts", {\n  method: "POST",\n  headers: {\n    "Authorization": "Bearer YOUR_SONARA_API_KEY",\n    "Content-Type": "application/json",\n  },\n  body: JSON.stringify(${body}),\n});\nconst audio = await res.blob();`;
    }
    return `curl -X POST ${PUBLIC_API_BASE}/tts \\\n  -H "Authorization: Bearer YOUR_SONARA_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '${body}' \\\n  --output speech.wav`;
  }, [lang, text, voiceId, speed]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Composer */}
      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-semibold text-[var(--color-ink)]">Playground</span>
          <button
            onClick={() => setText(SAMPLE)}
            className="text-[12px] text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
          >
            Reset sample
          </button>
        </div>

        <div className="relative">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder="Type something to speak…"
            className="w-full resize-none rounded-xl border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-3 text-sm outline-none focus:border-[var(--color-ink)]"
          />
          <span
            className={`absolute bottom-2 right-3 text-[11px] tabular-nums ${
              over ? "text-[var(--color-ember-orange)]" : "text-[var(--color-smoke)]"
            }`}
          >
            {chars}/{MAX_CHARS}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">
              Voice
            </span>
            <select
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
              className="h-9 w-full rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 text-sm outline-none focus:border-[var(--color-ink)]"
            >
              {!voices.some((v) => v.id === "nexa") && voices.length === 0 && (
                <option value="nexa">nexa</option>
              )}
              {voices.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-[var(--color-smoke)]">
              Speed · {speed.toFixed(2)}×
            </span>
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="mt-3 w-full accent-[var(--color-ink)]"
            />
          </label>
        </div>

        <button
          onClick={run}
          disabled={busy || over || !text.trim()}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--color-ink)] px-4 text-sm font-medium text-[var(--color-paper)] transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {busy ? (
            <>
              <IonIcon name="sync-outline" size={16} className="animate-spin" />
              Generating… {Math.round(progress * 100)}%
            </>
          ) : (
            <>
              <IonIcon name="play-outline" size={16} />
              Generate speech
            </>
          )}
        </button>

        {error && (
          <p className="text-[13px] text-[var(--color-ember-orange)]">{error}</p>
        )}

        {audioUrl && (
          <div className="flex items-center gap-3 rounded-xl border border-[var(--color-stone)] p-3">
            <audio ref={audioRef} src={audioUrl} controls className="h-9 w-full" />
            <a
              href={audioUrl}
              download="sonara-playground.wav"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--color-smoke)] hover:bg-[var(--color-warm-taupe)] hover:text-[var(--color-ink)]"
              aria-label="Download audio"
            >
              <IonIcon name="download-outline" size={16} />
            </a>
          </div>
        )}
      </Card>

      {/* Request preview */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--color-stone)] px-4 py-2.5">
          <span className="text-[13px] font-semibold text-[var(--color-ink)]">
            Request preview
          </span>
          <div className="flex gap-1">
            {(["curl", "python", "js"] as const).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${
                  lang === l
                    ? "bg-[var(--color-warm-taupe)] text-[var(--color-ink)]"
                    : "text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
                }`}
              >
                {l === "curl" ? "cURL" : l === "python" ? "Python" : "JavaScript"}
              </button>
            ))}
          </div>
        </div>
        <CodeBlock code={snippet} lang={lang} />
        <div className="border-t border-[var(--color-stone)] px-4 py-2.5 text-[12px] text-[var(--color-smoke)]">
          Live in-browser generation uses your session. In production, send this request from
          your server with an API key.
        </div>
      </Card>
    </div>
  );
}

/** Render a JS object as a Python dict literal for the snippet. */
function pyDict(obj: Record<string, unknown>): string {
  const parts = Object.entries(obj).map(([k, v]) =>
    typeof v === "string" ? `"${k}": ${JSON.stringify(v)}` : `"${k}": ${v}`
  );
  return `{${parts.join(", ")}}`;
}
