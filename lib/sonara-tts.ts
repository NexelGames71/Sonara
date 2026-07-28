export type SonaraTtsOptions = {
  voiceId?: string;
  model?: string;
  speed?: number;
  outputFormat?: "wav" | "mp3";
  stability?: number;
  similarity?: number;
  style?: number;
  speakerBoost?: boolean;
  latencyMode?: "quality" | "fast";
};

const audioCache = new Map<string, Blob>();
const AUDIO_CACHE_MAX_ITEMS = 30;

function ttsCacheKey(text: string, options: SonaraTtsOptions) {
  return JSON.stringify({
    text,
    voiceId: options.voiceId || "nexa",
    model: options.model || "sonara-0.5",
    speed: options.speed || 1,
    outputFormat: options.outputFormat || "wav",
    stability: options.stability,
    similarity: options.similarity,
    style: options.style,
    speakerBoost: options.speakerBoost,
    latencyMode: options.latencyMode || "quality",
  });
}

export async function sonaraTextToSpeech(
  text: string,
  options: SonaraTtsOptions = {}
): Promise<Blob> {
  const key = ttsCacheKey(text, options);
  const cached = audioCache.get(key);
  if (cached) return cached;

  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      voice_id: options.voiceId || "nexa",
      model: options.model || "sonara-0.5",
      speed: options.speed || 1,
      output_format: options.outputFormat || "wav",
      stability: options.stability,
      similarity: options.similarity,
      style: options.style,
      speaker_boost: options.speakerBoost,
      latency_mode: options.latencyMode,
    }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || `Sonara TTS failed (${res.status})`);
  }

  const blob = await res.blob();
  if (audioCache.size >= AUDIO_CACHE_MAX_ITEMS) {
    const oldest = audioCache.keys().next().value;
    if (oldest) audioCache.delete(oldest);
  }
  audioCache.set(key, blob);
  return blob;
}
