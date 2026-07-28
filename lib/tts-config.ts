/**
 * Public client for the editable Text-to-Speech page config. The page reads
 * this so presets, promo, placeholder, formats, and models are admin-editable
 * rather than hardcoded. Falls back to bundled defaults if the API is down.
 */

const RAW_API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002";
const API_BASE =
  RAW_API_BASE === "http://localhost:8002" ? "http://localhost:8003" : RAW_API_BASE;

export type TtsPreset = { icon: string; label: string; text: string };
export type TtsModelOption = { value: string; label: string };
export type TtsConfig = {
  title: string;
  placeholder: string;
  max_chars: number;
  promo: { enabled: boolean; icon: string; title: string; body: string };
  presets: TtsPreset[];
  output_formats: string[];
  models: TtsModelOption[];
  show_stability: boolean;
  show_similarity: boolean;
  show_style: boolean;
  show_speaker_boost: boolean;
  show_language_override: boolean;
};

export const DEFAULT_TTS_CONFIG: TtsConfig = {
  title: "Text to Speech",
  placeholder: "Start typing here or paste any text you want to turn into lifelike speech...",
  max_chars: 5000,
  promo: {
    enabled: true,
    icon: "sparkles-outline",
    title: "Try Sonara Studio",
    body: "Voiceovers, templates, and history in one editor.",
  },
  presets: [
    { icon: "book-outline", label: "Narrate a story", text: "Once, in a town wrapped in fog, a lighthouse keeper heard a voice on the wind — and everything changed." },
    { icon: "happy-outline", label: "Tell a silly joke", text: "Why did the scarecrow win an award? Because he was outstanding in his field." },
    { icon: "megaphone-outline", label: "Record an advertisement", text: "Introducing Sonara — studio-grade voice for every creator. Sign up today and hear the difference." },
    { icon: "globe-outline", label: "Speak in different languages", text: "Hello and welcome. Bonjour et bienvenue. Hola y bienvenidos. One voice, many languages." },
    { icon: "film-outline", label: "Direct a dramatic movie scene", text: "You said you'd never come back. And yet — here you are, standing in the rain, exactly where we started." },
    { icon: "game-controller-outline", label: "Hear from a video game character", text: "Adventurer! The gates of the Obsidian Keep are open. Steel your nerves — glory waits within." },
    { icon: "mic-outline", label: "Introduce your podcast", text: "Welcome back to the show. I'm your host, and today we're diving into something I've been dying to talk about." },
    { icon: "leaf-outline", label: "Guide a meditation class", text: "Close your eyes. Breathe in slowly… and release. Let your shoulders soften as the world grows quiet." },
  ],
  output_formats: ["WAV 44.1 kHz", "MP3 44.1 kHz (128 kbps)", "MP3 22.05 kHz (64 kbps)"],
  models: [{ value: "sonara-0.5", label: "Sonara 0.5" }],
  show_stability: true,
  show_similarity: true,
  show_style: true,
  show_speaker_boost: true,
  show_language_override: true,
};

export async function fetchTtsConfig(): Promise<TtsConfig> {
  try {
    const res = await fetch(`${API_BASE}/api/tts-config`, { cache: "no-store" });
    if (!res.ok) return DEFAULT_TTS_CONFIG;
    const data = await res.json();
    return { ...DEFAULT_TTS_CONFIG, ...data };
  } catch {
    return DEFAULT_TTS_CONFIG;
  }
}
