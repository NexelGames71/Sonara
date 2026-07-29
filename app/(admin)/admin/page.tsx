"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  adminAssistantChat,
  adminDashboard,
  type AdminDashboard,
} from "@/lib/admin-api";
import { useAdminAutoRefresh } from "@/lib/admin-refresh";
import { sonaraTextToSpeech } from "@/lib/sonara-tts";
import { IonIcon } from "@/components/IonIcon";

type AssistantMessage = {
  role: "admin" | "assistant";
  text: string;
  ttsText?: string;
};

function collectPageContext() {
  const visibleText = document.body.innerText
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 6000);
  return {
    path: window.location.pathname,
    title: document.title,
    visible_text: visibleText,
  };
}

function plainAssistantText(text: string) {
  return text
    .replace(/```(?:\w+)?\n?([\s\S]*?)```/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/\*\*|__|`|\*/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

function splitSpeechText(text: string, maxChars = 420) {
  const clean = text.replace(/\n+/g, ". ").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?]+[.!?]?/g) || [clean];
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences.map((part) => part.trim()).filter(Boolean)) {
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      const words = sentence.split(/\s+/);
      let wordChunk = "";
      for (const word of words) {
        const next = wordChunk ? `${wordChunk} ${word}` : word;
        if (next.length > maxChars && wordChunk) {
          chunks.push(wordChunk);
          wordChunk = word;
        } else {
          wordChunk = next;
        }
      }
      if (wordChunk) chunks.push(wordChunk);
      continue;
    }

    const next = current ? `${current} ${sentence}` : sentence;
    if (next.length > maxChars && current) {
      chunks.push(current);
      current = sentence;
    } else {
      current = next;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantMessages, setAssistantMessages] = useState<AssistantMessage[]>([
    {
      role: "assistant",
      text: "Ask me about platform health, feedback, announcements, voices, or usage.",
    },
  ]);
  const [assistantBusy, setAssistantBusy] = useState(false);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [voicePhase, setVoicePhase] = useState<"idle" | "converting" | "playing">("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const speechRunRef = useRef(0);

  function reload() {
    adminDashboard()
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed"));
  }

  useEffect(() => {
    reload();
  }, []);
  useAdminAutoRefresh(reload);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    };
  }, []);

  async function submitAssistant(event: FormEvent) {
    event.preventDefault();
    const message = assistantInput.trim();
    if (!message || assistantBusy) return;
    setAssistantInput("");
    setAssistantError(null);
    setVoiceNotice(null);
    setAssistantBusy(true);
    setAssistantMessages((prev) => [...prev, { role: "admin", text: message }]);
    try {
      const result = await adminAssistantChat(
        message,
        assistantMessages,
        collectPageContext()
      );
      const reply = plainAssistantText(result.reply);
      const ttsText = reply;
      setAssistantMessages((prev) => [
        ...prev,
        { role: "assistant", text: reply, ttsText },
      ]);
      if (result.action_executed) reload();
      void speakAssistant(ttsText);
    } catch (e) {
      setAssistantError(e instanceof Error ? e.message : "Assistant failed");
    } finally {
      setAssistantBusy(false);
    }
  }

  async function speakAssistant(text: string, voiceId = "nexa") {
    const clean = plainAssistantText(text);
    if (!clean) return;
    const runId = speechRunRef.current + 1;
    speechRunRef.current = runId;
    audioRef.current?.pause();
    setVoicePhase("converting");
    setVoiceNotice(null);
    try {
      for (const chunk of splitSpeechText(clean)) {
        if (runId !== speechRunRef.current) return;
        setVoicePhase("converting");
        const blob = await sonaraTextToSpeech(chunk, {
          voiceId,
          model: "sonara-0.5",
          speed: 1,
          outputFormat: "wav",
          stability: 0.35,
          similarity: 0.75,
          style: 0,
          speakerBoost: true,
          latencyMode: "fast",
        });
        if (runId !== speechRunRef.current) return;
        if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        const audio = audioRef.current;
        if (!audio) return;
        audio.src = url;
        setVoicePhase("playing");
        await new Promise<void>((resolve, reject) => {
          audio.onended = () => resolve();
          audio.onerror = () => reject(new Error("Sonara voice playback failed."));
          audio.play().catch(reject);
        });
      }
      if (runId === speechRunRef.current) setVoicePhase("idle");
    } catch (e) {
      if (runId !== speechRunRef.current) return;
      const detail = e instanceof Error ? e.message : "Audio playback failed";
      setVoiceNotice(`Sonara voice is unavailable right now. ${detail}`);
      setVoicePhase("idle");
    }
  }

  if (error) {
    return <p className="text-sm text-[var(--color-ember-orange)]">{error}</p>;
  }
  if (!data) {
    return (
      <div className="h-40 animate-pulse rounded-[20px] bg-[var(--color-warm-taupe)]" />
    );
  }

  const cards = [
    { label: "Voices", value: data.voices, href: "/admin/voices" },
    { label: "Categories", value: data.categories, href: "/admin/categories" },
    { label: "Collections", value: data.collections, href: "/admin/collections" },
    { label: "Highlights", value: data.highlights, href: "/admin/highlights" },
    { label: "Models", value: data.models_count, href: "/admin/models" },
    { label: "Generations", value: data.generations, href: "/admin/generations" },
  ];

  return (
    <div>
      <h1 className="font-display text-3xl">Dashboard</h1>
      <p className="mt-1 text-sm text-[var(--color-smoke)]">
        Catalog and platform health.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="rounded-[20px] bg-[var(--color-warm-taupe)] p-5 transition hover:shadow-[var(--shadow-soft)]"
          >
            <p className="text-xs uppercase tracking-wide text-[var(--color-ash)]">
              {c.label}
            </p>
            <p className="mt-2 text-3xl font-medium tabular-nums">{c.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 rounded-[20px] border border-[var(--color-stone)] p-5">
        <h2 className="text-sm font-medium">TTS models</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {Object.entries(data.model_status || {}).map(([id, st]) => (
            <li key={id} className="flex justify-between gap-4">
              <span className="font-mono text-xs">{id}</span>
              <span className="text-[var(--color-smoke)]">
                {st.loaded ? "loaded" : "idle"}
                {st.error ? ` · ${st.error}` : ""}
              </span>
            </li>
          ))}
          {Object.keys(data.model_status || {}).length === 0 && (
            <li className="text-[var(--color-ash)]">No model load attempts yet.</li>
          )}
        </ul>
      </div>

      {data.admin?.is_super_admin && (
        <section className="mt-8 rounded-[20px] border border-[var(--color-stone)] bg-white p-5 shadow-[0_1px_4px_rgba(24,24,27,0.05)]">
          <audio ref={audioRef} className="hidden" />
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <img src="/sonara-icon.png" alt="" className="h-7 w-7 rounded-full" />
                <h2 className="text-lg font-semibold">Sonara Assistant</h2>
              </div>
              <p className="mt-1 text-sm text-[var(--color-smoke)]">
                SuperAdmin-only assistant for platform operations.
              </p>
            </div>
            <span className="rounded-full bg-black px-3 py-1 text-xs font-semibold text-white">
              SuperAdmin
            </span>
          </div>

          <div className="mt-5 max-h-[360px] space-y-3 overflow-y-auto pr-1">
            {assistantMessages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex gap-3 ${message.role === "admin" ? "justify-end" : ""}`}
              >
                {message.role === "assistant" && (
                  <img src="/sonara-icon.png" alt="" className="mt-1 h-8 w-8 rounded-full" />
                )}
                <div
                  className={`max-w-[min(760px,90%)] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    message.role === "admin"
                      ? "bg-black text-white"
                      : "bg-[var(--color-warm-taupe)] text-[var(--color-ink)]"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.text}</p>
                  {message.role === "assistant" && index > 0 && (
                    <button
                      type="button"
                      onClick={() => speakAssistant(message.text)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-[var(--color-ink)] hover:bg-[#f6f3ef]"
                    >
                      <IonIcon name="volume-high-outline" size={14} />
                      Play with Sonara
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={submitAssistant} className="mt-5 flex gap-2">
            <input
              value={assistantInput}
              onChange={(event) => setAssistantInput(event.target.value)}
              placeholder="Ask Sonara Assistant what needs attention..."
              className="min-w-0 flex-1 rounded-full border border-[var(--color-stone)] bg-white px-4 py-3 text-sm outline-none focus:border-[var(--color-ink)]"
            />
            <button
              type="submit"
              disabled={assistantBusy || !assistantInput.trim()}
              className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
            >
              <IonIcon name={assistantBusy ? "sync-outline" : "send-outline"} size={16} />
              {assistantBusy ? "Thinking" : "Ask"}
            </button>
          </form>
          {(assistantError || voiceNotice || voicePhase !== "idle") && (
            <p
              className={`mt-3 text-xs ${
                assistantError ? "text-[var(--color-ember-orange)]" : "text-[var(--color-smoke)]"
              }`}
            >
              {assistantError ||
                voiceNotice ||
                (voicePhase === "converting"
                  ? "Converting response with Sonara..."
                  : "Speaking with Sonara...")}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
