// API client for the Sonara backend

import { getApiJwt, getCurrentUser } from "./auth";

const RAW_API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002";
const API_BASE =
  RAW_API_BASE === "http://localhost:8002" ? "http://localhost:8003" : RAW_API_BASE;

export function apiAssetUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${API_BASE}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Voice {
  id: string;
  name: string;
  description: string;
  voice_type: string;
  gender: string;
  accent: string;
  language: string;
  tags: string[];
  has_preview: boolean;
  verified: boolean;
  trending: boolean;
  additional_language_count: number;
  created_at: string;
  avatar_palette: string[];
  avatar_icon: string;
  avatar_image_url: string | null;
}

export interface Collection {
  id: string;
  title: string;
  description: string;
  voice_ids: string[];
  accent: string[];
  glyph: string;
}

export interface Plan {
  id: string;
  name: string;
  monthly_char_quota: number;
  is_free: boolean;
  sort_order: number;
  price_monthly_cents?: number | null;
  price_annual_cents?: number | null;
  tagline?: string | null;
  benefits?: string[];
  has_yearly?: boolean;
}

export interface BillingStatus {
  plan: {
    id: string;
    name: string;
    monthly_char_quota: number;
    is_free: boolean;
  };
  usage: {
    year_month: string;
    chars_used: number;
    chars_quota: number;
    topup_balance?: number;
  };
  subscription: {
    id: string;
    status: string;
    plan_id: string;
    plan_name: string;
    plan_type: string;
    interval: string;
    polar_subscription_id: string | null;
    polar_checkout_id: string | null;
    activation_date: string | null;
    expiration_date: string | null;
    current_period_start: string | null;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
  } | null;
  polar_configured: boolean;
}

/**
 * The active workspace id, persisted by the workspace context. Sent as
 * `X-Workspace-Id` so the API scopes usage, generations, voices, and
 * billing to the selected workspace. Absent/personal → the backend
 * defaults to the user's personal workspace (id == user id).
 */
function activeWorkspaceId(): string | null {
  try {
    return localStorage.getItem("sonara.activeWorkspaceId");
  } catch {
    return null;
  }
}

async function authHeaders(
  extra?: Record<string, string>
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...(extra || {}) };
  const jwt = await getApiJwt();
  if (!jwt) {
    throw new Error(
      "Could not create an Appwrite session token. Sign out and sign in again."
    );
  }
  headers.Authorization = `Bearer ${jwt}`;
  const ws = activeWorkspaceId();
  if (ws) headers["X-Workspace-Id"] = ws;
  return headers;
}

async function optionalAuthHeaders(
  extra?: Record<string, string>
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...(extra || {}) };
  const current = await getCurrentUser();
  if (!current) return headers;
  const jwt = await getApiJwt();
  if (jwt) headers.Authorization = `Bearer ${jwt}`;
  const ws = activeWorkspaceId();
  if (ws) headers["X-Workspace-Id"] = ws;
  return headers;
}

function detailToMessage(detail: unknown): string | null {
  if (typeof detail === "string") return detail;
  if (detail && typeof detail === "object") {
    const message = (detail as { message?: unknown }).message;
    if (typeof message === "string") return message;
  }
  return null;
}

async function apiErrorMessage(res: Response): Promise<string> {
  const raw = await res.text().catch(() => "");
  if (!raw) return res.statusText || "Request failed";

  try {
    const payload = JSON.parse(raw) as {
      detail?: unknown;
      message?: unknown;
      error?: unknown;
    };
    const message =
      detailToMessage(payload.detail) ??
      detailToMessage(payload.message) ??
      detailToMessage(payload.error);
    if (message) return message;
  } catch {
    // Fall through to raw text.
  }

  return raw;
}

export interface WorkspaceDTO {
  id: string;
  name: string;
  role: string;
  personal: boolean;
}

/**
 * Reconcile the caller's Appwrite team memberships into the backend mirror and
 * return the authoritative workspace list (personal + teams). Call after login
 * and after any create/join/leave so scoping (`X-Workspace-Id`) is honored.
 */
export async function syncWorkspaces(): Promise<WorkspaceDTO[]> {
  const res = await fetch(`${API_BASE}/api/workspaces/sync`, {
    method: "POST",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Workspace sync failed (${res.status}): ${msg}`);
  }
  const data = await res.json();
  return data.workspaces as WorkspaceDTO[];
}

// Public catalog data changes rarely; let the browser/CDN honor the API's
// Cache-Control headers instead of forcing a network round trip every time
// (was `cache: "no-store"`, which defeated caching). See docs/PERFORMANCE.md.
let voicesCachePromise: Promise<Voice[]> | null = null;
let bootstrapCachePromise: Promise<Bootstrap> | null = null;

export async function fetchVoices(): Promise<Voice[]> {
  if (!voicesCachePromise) {
    voicesCachePromise = fetch(`${API_BASE}/api/voices`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Voices request failed (${res.status})`);
        const data = await res.json();
        return data.voices as Voice[];
      })
      .catch((err) => {
        voicesCachePromise = null;
        throw err;
      });
  }
  return voicesCachePromise;
}

export type Bootstrap = {
  voices: Voice[];
  models: { id: string; label: string; description: string; is_default: boolean }[];
  templates: ScriptTemplate[];
  categories: Category[];
  tts_config: Record<string, unknown>;
};

export async function fetchBootstrap(): Promise<Bootstrap> {
  if (!bootstrapCachePromise) {
    bootstrapCachePromise = fetch(`${API_BASE}/api/bootstrap`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Bootstrap request failed (${res.status})`);
        return res.json();
      })
      .catch((err) => {
        bootstrapCachePromise = null;
        throw err;
      });
  }
  return bootstrapCachePromise;
}

export async function fetchFavoriteVoiceIds(): Promise<string[]> {
  const current = await getCurrentUser();
  if (!current) return [];
  const res = await fetch(`${API_BASE}/api/me/favorites`, {
    cache: "no-store",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Favorites failed (${res.status}): ${msg}`);
  }
  const data = await res.json();
  return Array.isArray(data.voice_ids) ? data.voice_ids : [];
}

export async function setVoiceFavorite(
  voiceId: string,
  favorite: boolean
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/me/favorites/${voiceId}`, {
    method: favorite ? "PUT" : "DELETE",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Favorite failed (${res.status}): ${msg}`);
  }
}

export async function trackPageEvent(payload: {
  path: string;
  event_type?: string;
  voice_id?: string;
  load_ms?: number;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const body = {
    anonymous_id: anonymousAnalyticsId(),
    referrer: typeof document !== "undefined" ? document.referrer : "",
    ...payload,
  };
  await fetch(`${API_BASE}/api/analytics/page-event`, {
    method: "POST",
    headers: await optionalAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {});
}

function anonymousAnalyticsId(): string {
  if (typeof window === "undefined") return "";
  try {
    const key = "sonara.analyticsId";
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(key, generated);
    return generated;
  } catch {
    return "";
  }
}

export interface PromoCardConfig {
  id: string;
  speech_id: string;
  audio_url: string;
  title: string;
  subtitle: string;
  bullets: string[];
  cta_label: string;
  cta_href: string;
  ctas?: Array<{ label: string; href: string }>;
  orb_palette: string[];
  orb_design: string;
  active?: boolean;
  sort_order?: number;
}

export interface PromoConfig extends PromoCardConfig {
  cards: PromoCardConfig[];
}

/** Admin-configurable promo-card settings (audio, title, subtitle). */
export async function fetchPromo(): Promise<PromoConfig> {
  const res = await fetch(`${API_BASE}/api/promo`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Promo request failed (${res.status})`);
  return res.json();
}

export function previewUrl(voiceId: string): string {
  return `${API_BASE}/api/voices/${voiceId}/preview`;
}

export async function fetchCollections(): Promise<Collection[]> {
  const res = await fetch(`${API_BASE}/api/collections`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Collections request failed (${res.status})`);
  const data = await res.json();
  return data.collections as Collection[];
}

export async function fetchPlans(): Promise<Plan[]> {
  const res = await fetch(`${API_BASE}/api/billing/plans`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Plans request failed (${res.status})`);
  const data = await res.json();
  return data.plans as Plan[];
}

export interface TopupPack {
  product_id: string;
  label: string;
  characters: number;
  price_cents: number;
  tier: "standard" | "premium";
}

export interface PwywTier {
  product_id: string;
  tier: "standard" | "premium";
  min_cents: number;
  chars_per_cent: number;
}

export interface TopupOptions {
  pwyw: PwywTier[];
  packs: TopupPack[];
}

/** Public catalog: pay-what-you-want tiers + fixed packs. */
export async function fetchTopupOptions(): Promise<TopupOptions> {
  const res = await fetch(`${API_BASE}/api/billing/topup/packs`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Packs request failed (${res.status})`);
  const data = await res.json();
  return { pwyw: data.pwyw ?? [], packs: data.packs ?? [] };
}

/** @deprecated use fetchTopupOptions — kept for existing callers. */
export async function fetchTopupPacks(): Promise<TopupPack[]> {
  return (await fetchTopupOptions()).packs;
}

/**
 * Start a Polar checkout for a top-up. Pass `amountCents` for pay-what-you-want
 * tiers (min enforced server-side); omit it for fixed packs. Returns the URL.
 */
export async function topupCheckout(
  productId: string,
  amountCents?: number
): Promise<string> {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const res = await fetch(`${API_BASE}/api/billing/topup`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      product_id: productId,
      amount_cents: amountCents,
      success_url: `${origin}/account/billing?topup=success`,
      return_url: `${origin}/api-pricing`,
    }),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Top-up failed (${res.status}): ${msg}`);
  }
  return (await res.json()).url as string;
}

// Several components fetch billing on mount (sidebar, studio, settings, …). The
// call is a slow one, so de-dupe concurrent/rapid fetches: share one in-flight
// request and briefly cache the result instead of hitting the API 5-6x per load.
let _billingInFlight: Promise<BillingStatus> | null = null;
let _billingCache: { at: number; value: BillingStatus } | null = null;
const BILLING_TTL_MS = 5000;

async function _fetchBillingStatus(): Promise<BillingStatus> {
  const res = await fetch(`${API_BASE}/api/me/billing`, {
    cache: "no-store",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Billing status failed (${res.status}): ${msg}`);
  }
  return res.json();
}

export async function fetchBillingStatus(): Promise<BillingStatus> {
  const now = Date.now();
  if (_billingCache && now - _billingCache.at < BILLING_TTL_MS) {
    return _billingCache.value;
  }
  if (_billingInFlight) return _billingInFlight;
  _billingInFlight = _fetchBillingStatus()
    .then((value) => {
      _billingCache = { at: Date.now(), value };
      return value;
    })
    .finally(() => {
      _billingInFlight = null;
    });
  return _billingInFlight;
}

export async function syncBillingStatus(): Promise<{
  synced: boolean;
  workspace_id: string;
  subscription_ids: string[];
}> {
  const res = await fetch(`${API_BASE}/api/me/billing/sync`, {
    method: "POST",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Billing sync failed (${res.status}): ${msg}`);
  }
  return res.json();
}

export async function startCheckout(
  planId: string,
  interval: "month" | "year" = "month"
): Promise<string> {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const workspaceId = activeWorkspaceId();
  const res = await fetch(`${API_BASE}/api/billing/checkout`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      plan_id: planId,
      interval,
      workspace_id: workspaceId,
      success_url: `${origin}/account/billing?checkout=success`,
      return_url: `${origin}/pricing`,
    }),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Checkout failed (${res.status}): ${msg}`);
  }
  const data = await res.json();
  return data.url as string;
}

export async function openBillingPortal(): Promise<string> {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const res = await fetch(`${API_BASE}/api/billing/portal`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ return_url: `${origin}/account/billing` }),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Portal failed (${res.status}): ${msg}`);
  }
  const data = await res.json();
  return data.url as string;
}

// ---------------------------------------------------------------------------
// Catalog extras + account
// ---------------------------------------------------------------------------

export interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  sort_order: number;
}

export interface Highlight {
  id: string;
  type: string;
  target_id: string | null;
  title: string;
  body: string;
  sort_order: number;
}

export interface ScriptTemplate {
  id: string;
  title: string;
  blurb: string;
  icon: string;
  from_color: string;
  to_color: string;
  image_url: string | null;
  voice_id: string | null;
  script: string;
  sort_order: number;
}

export interface Generation {
  id: string;
  voice_id: string;
  model_id: string;
  text: string;
  char_count: number;
  duration_seconds: number | null;
  status: string;
  created_at: string;
  card_background_id: string | null;
  // Direct-download URL for the audio. In production this is a presigned
  // Cloudflare R2 URL (absolute) so playback fetches straight from R2 instead
  // of hitting the tunnel per file; in local mode it's the relative API path.
  audio_url: string | null;
}

export interface PromoVideo {
  id: string;
  model_id: string;
  product_name: string;
  prompt: string;
  aspect_ratio: "16:9" | "9:16" | "1:1";
  width: number;
  height: number;
  num_frames: number;
  frame_rate: number;
  seed: number;
  status: "running" | "completed" | "failed" | string;
  generation_seconds: number | null;
  error: string | null;
  created_at: string;
  video_url: string | null;
}

export interface PromoVideoRequest {
  product_name: string;
  product_description: string;
  audience: string;
  call_to_action: string;
  style: string;
  aspect_ratio: "16:9" | "9:16" | "1:1";
  duration_seconds: number;
  seed?: number;
}

export interface PageStatus {
  pages: {
    promo_video: {
      enabled: boolean;
      path: string;
    };
  };
}

export interface InAppNotification {
  id: string;
  audience: "user" | "admin" | string;
  kind: string;
  category: string;
  title: string;
  body: string;
  action_url: string;
  image_url: string | null;
  overlay_text: string;
  announcement_id: string | null;
  feedback_id: string | null;
  read_at: string | null;
  created_at: string;
}

export interface UsageSummary {
  year_month: string;
  chars_used: number;
  chars_quota: number;
  plan_id: string;
  plan_name: string;
}

export interface ApiKeyRow {
  id: string;
  name: string;
  prefix: string;
  created_at: string;
  last_used_at: string | null;
  scopes: string[]; // [] = unrestricted (full access)
  expires_at?: string | null;
  key?: string;
}

export type CreateApiKeyOptions = {
  name: string;
  restricted?: boolean;
  scopes?: string[];
  expires_in_days?: number | null;
};

export async function fetchCategories(): Promise<Category[]> {
  const res = await fetch(`${API_BASE}/api/categories`);
  if (!res.ok) throw new Error(`Categories request failed (${res.status})`);
  const data = await res.json();
  return data.categories as Category[];
}

export async function fetchHighlights(): Promise<Highlight[]> {
  const res = await fetch(`${API_BASE}/api/highlights`);
  if (!res.ok) throw new Error(`Highlights request failed (${res.status})`);
  const data = await res.json();
  return data.highlights as Highlight[];
}

export async function fetchTemplates(): Promise<ScriptTemplate[]> {
  const res = await fetch(`${API_BASE}/api/templates`);
  if (!res.ok) throw new Error(`Templates request failed (${res.status})`);
  const data = await res.json();
  return data.templates as ScriptTemplate[];
}

export async function fetchUsage(): Promise<UsageSummary> {
  const res = await fetch(`${API_BASE}/api/me/usage`, {
    cache: "no-store",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Usage failed (${res.status}): ${msg}`);
  }
  return res.json();
}

export async function fetchGenerations(limit = 24): Promise<Generation[]> {
  const res = await fetch(`${API_BASE}/api/me/generations?limit=${limit}`, {
    cache: "no-store",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Generations failed (${res.status}): ${msg}`);
  }
  const data = await res.json();
  return data.generations as Generation[];
}

export async function fetchGenerationAudio(generationId: string): Promise<Blob> {
  const res = await fetch(
    `${API_BASE}/api/me/generations/${generationId}/audio`,
    { headers: await authHeaders() }
  );
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Audio failed (${res.status}): ${msg}`);
  }
  return res.blob();
}

export async function deleteGeneration(generationId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/me/generations/${generationId}`, {
    method: "DELETE",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Delete failed (${res.status}): ${msg}`);
  }
}

export async function isolateVoice(file: File, strength = 0.9): Promise<Blob> {
  const form = new FormData();
  form.set("file", file);
  form.set("strength", String(strength));
  const res = await fetch(`${API_BASE}/api/voice-isolator`, {
    method: "POST",
    headers: await authHeaders(),
    body: form,
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Isolation failed (${res.status}): ${msg}`);
  }
  return res.blob();
}

export function promoVideoUrl(path?: string | null): string | null {
  if (!path) return null;
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export async function fetchPageStatus(): Promise<PageStatus> {
  const res = await fetch(`${API_BASE}/api/page-status`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Page status failed (${res.status})`);
  return res.json();
}

export async function submitFeedback(body: {
  category: string;
  subject: string;
  message: string;
  path?: string;
}): Promise<void> {
  const res = await fetch(`${API_BASE}/api/feedback`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Feedback failed (${res.status}): ${msg}`);
  }
}

export async function fetchNotifications(
  limit = 30
): Promise<{ notifications: InAppNotification[]; unread: number }> {
  const res = await fetch(`${API_BASE}/api/me/notifications?limit=${limit}`, {
    cache: "no-store",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Notifications failed (${res.status}): ${msg}`);
  }
  return res.json();
}

export async function markNotificationRead(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/me/notifications/${id}/read`, {
    method: "POST",
    headers: await authHeaders(),
    keepalive: true,
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Notification update failed (${res.status}): ${msg}`);
  }
}

export async function markAllNotificationsRead(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/me/notifications/read-all`, {
    method: "POST",
    headers: await authHeaders(),
    keepalive: true,
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Notification update failed (${res.status}): ${msg}`);
  }
}

export async function fetchPromoVideos(limit = 20): Promise<PromoVideo[]> {
  const res = await fetch(`${API_BASE}/api/me/promo-videos?limit=${limit}`, {
    cache: "no-store",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Promo videos failed (${res.status}): ${msg}`);
  }
  const data = await res.json();
  return data.videos as PromoVideo[];
}

export async function fetchPromoVideo(videoId: string): Promise<PromoVideo> {
  const res = await fetch(`${API_BASE}/api/me/promo-videos/${videoId}`, {
    cache: "no-store",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Promo video failed (${res.status}): ${msg}`);
  }
  return res.json();
}

export async function fetchPromoVideoFile(videoId: string): Promise<Blob> {
  const res = await fetch(`${API_BASE}/api/me/promo-videos/${videoId}/file`, {
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Promo video file failed (${res.status}): ${msg}`);
  }
  return res.blob();
}

export async function generatePromoVideo(
  payload: PromoVideoRequest
): Promise<PromoVideo> {
  const res = await fetch(`${API_BASE}/api/promo-videos`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Promo video failed (${res.status}): ${msg}`);
  }
  return res.json();
}

export function cardBackgroundImageUrl(backgroundId?: string | null): string | null {
  if (!backgroundId) return null;
  return `${API_BASE}/api/card-backgrounds/${backgroundId}/image`;
}

export async function fetchApiKeys(): Promise<ApiKeyRow[]> {
  const res = await fetch(`${API_BASE}/api/me/api-keys`, {
    cache: "no-store",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`API keys failed (${res.status}): ${msg}`);
  }
  const data = await res.json();
  return data.api_keys as ApiKeyRow[];
}

export async function createApiKey(opts: CreateApiKeyOptions): Promise<ApiKeyRow> {
  const res = await fetch(`${API_BASE}/api/me/api-keys`, {
    method: "POST",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      name: opts.name,
      restricted: opts.restricted ?? false,
      scopes: opts.scopes ?? [],
      expires_in_days: opts.expires_in_days ?? null,
    }),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Create key failed (${res.status}): ${msg}`);
  }
  return res.json();
}

export async function revokeApiKey(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/me/api-keys/${id}`, {
    method: "DELETE",
    headers: await authHeaders(),
  });
  if (!res.ok) {
    const msg = await apiErrorMessage(res);
    throw new Error(`Revoke failed (${res.status}): ${msg}`);
  }
}

/**
 * Generate speech. Returns a WAV blob plus response metadata.
 * Sends Appwrite JWT when available (required when API enforces TTS auth).
 */
export type TtsSettings = {
  stability?: number;
  similarity?: number;
  style?: number;
  speaker_boost?: boolean;
  output_format?: "wav" | "mp3";
  language?: string;
  translate?: boolean;
};

export async function generateSpeech(
  text: string,
  voiceId: string,
  speed: number,
  onProgress?: (p: number) => void,
  model: string = "sonara-0.5",
  settings?: TtsSettings
): Promise<{
  blob: Blob;
  generationId: string | null;
  cardBackgroundId: string | null;
}> {
  let prog = 0;
  const interval = setInterval(() => {
    prog = Math.min(prog + 0.05, 0.9);
    onProgress?.(prog);
  }, 200);

  try {
    const res = await fetch(`${API_BASE}/api/tts`, {
      method: "POST",
      headers: await authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ text, voice_id: voiceId, speed, model, ...settings }),
    });
    if (!res.ok) {
      const msg = await apiErrorMessage(res);
      throw new Error(`TTS failed (${res.status}): ${msg}`);
    }
    onProgress?.(1);
    return {
      blob: await res.blob(),
      generationId: res.headers.get("X-Generation-Id"),
      cardBackgroundId: res.headers.get("X-Card-Background-Id"),
    };
  } finally {
    clearInterval(interval);
  }
}
