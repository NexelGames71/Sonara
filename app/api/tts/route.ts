import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type CachedAudio = {
  audio: ArrayBuffer;
  headers: Record<string, string>;
  createdAt: number;
};

const ttsCache = new Map<string, CachedAudio>();
const TTS_CACHE_TTL_MS = 10 * 60 * 1000;
const TTS_CACHE_MAX_ITEMS = 50;

function normalizeUrl(url: string) {
  return url.replace(/\/+$/, "");
}

function sonaraApiUrls() {
  const primary = normalizeUrl(
    process.env.SONARA_API_URL ||
      process.env.SONARA_API_BASE ||
      "https://api.sonara.trynexa-ai.com"
  );
  const fallback = process.env.SONARA_API_FALLBACK_URL
    ? normalizeUrl(process.env.SONARA_API_FALLBACK_URL)
    : "http://localhost:8003";
  const productionFallback = normalizeUrl(
    process.env.SONARA_API_PROXY_URL ||
      process.env.SONARA_API_URL ||
      "http://localhost:8003"
  );
  const preferLocal =
    process.env.SONARA_TTS_PREFER_LOCAL === "1" ||
    (process.env.NODE_ENV !== "production" && fallback.includes("localhost"));
  return Array.from(
    new Set(
      preferLocal
        ? [fallback, primary, productionFallback]
        : [primary, productionFallback, fallback]
    )
  );
}

function errorMessage(status: number, body: string) {
  const trimmed = body.trim();
  if (!trimmed) return `Sonara API returned ${status}`;
  try {
    const parsed = JSON.parse(trimmed);
    const detail = parsed?.detail || parsed?.error || parsed?.message;
    if (detail) return `Sonara API returned ${status}: ${detail}`;
  } catch {
    // Plain text response.
  }
  return `Sonara API returned ${status}: ${trimmed.slice(0, 400)}`;
}

function audioResponse(
  res: Response | null,
  audio: ArrayBuffer,
  extraHeaders: Record<string, string> = {}
) {
  return new NextResponse(audio.slice(0), {
    status: 200,
    headers: {
      "Content-Type": res?.headers.get("Content-Type") || "audio/wav",
      "Content-Disposition":
        res?.headers.get("Content-Disposition") || 'inline; filename="sonara.wav"',
      "X-Generation-Seconds": res?.headers.get("X-Generation-Seconds") || "",
      "X-Audio-Duration": res?.headers.get("X-Audio-Duration") || "",
      "X-Generation-Id": res?.headers.get("X-Generation-Id") || "",
      ...extraHeaders,
    },
  });
}

function cacheKey(body: Record<string, unknown>) {
  return JSON.stringify(body);
}

function readCachedAudio(key: string) {
  const cached = ttsCache.get(key);
  if (!cached) return null;
  if (Date.now() - cached.createdAt > TTS_CACHE_TTL_MS) {
    ttsCache.delete(key);
    return null;
  }
  return audioResponse(null, cached.audio, {
    ...cached.headers,
    "X-TTS-Cache": "HIT",
  });
}

function writeCachedAudio(
  key: string,
  res: Response,
  audio: ArrayBuffer
) {
  if (ttsCache.size >= TTS_CACHE_MAX_ITEMS) {
    const oldest = ttsCache.keys().next().value;
    if (oldest) ttsCache.delete(oldest);
  }
  ttsCache.set(key, {
    audio: audio.slice(0),
    headers: {
      "Content-Type": res.headers.get("Content-Type") || "audio/wav",
      "Content-Disposition":
        res.headers.get("Content-Disposition") || 'inline; filename="sonara.wav"',
      "X-Audio-Duration": res.headers.get("X-Audio-Duration") || "",
    },
    createdAt: Date.now(),
  });
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.SONARA_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "SONARA_API_KEY is not set in frontend/.env.local. Create or copy a Sonara API key and restart the frontend.",
      },
      { status: 500 }
    );
  }

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const text = String(payload.text ?? "").trim();
  if (!text) {
    return NextResponse.json({ error: "No text" }, { status: 400 });
  }

  const body = {
    text,
    voice_id: String(payload.voice_id || "nexa"),
    model: String(payload.model || "sonara-0.5"),
    speed: Number(payload.speed ?? 1),
    output_format: payload.output_format === "mp3" ? "mp3" : "wav",
    stability: Number(payload.stability ?? 0.5),
    similarity: Number(payload.similarity ?? 0.75),
    style: Number(payload.style ?? 0),
    speaker_boost: payload.speaker_boost !== false,
    latency_mode: payload.latency_mode === "fast" ? "fast" : "quality",
  };
  const key = cacheKey(body);
  const cached = readCachedAudio(key);
  if (cached) return cached;

  let lastError = "Sonara request failed";
  for (const baseUrl of sonaraApiUrls()) {
    try {
      const res = await fetch(`${baseUrl}/v1/tts`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        lastError = errorMessage(res.status, await res.text());
        continue;
      }

      const audio = await res.arrayBuffer();
      writeCachedAudio(key, res, audio);
      return audioResponse(res, audio, { "X-TTS-Cache": "MISS" });
    } catch (e) {
      lastError = e instanceof Error ? e.message : "Sonara request failed";
    }
  }

  return NextResponse.json({ error: lastError }, { status: 502 });
}
