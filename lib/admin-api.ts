/**
 * Admin API client — all calls require an Appwrite JWT for a user
 * with the `admin` label (verified server-side).
 */

import { getApiJwt } from "./auth";

const RAW_API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002";
const API_BASE =
  RAW_API_BASE === "http://localhost:8002" ? "http://localhost:8003" : RAW_API_BASE;

export function adminAssetUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return "";
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${API_BASE}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

async function adminFetch(path: string, init?: RequestInit) {
  const jwt = await getApiJwt();
  if (!jwt) throw new Error("Not signed in");

  const headers = new Headers(init?.headers || {});
  headers.set("Authorization", `Bearer ${jwt}`);
  // Let the browser set multipart boundary for FormData
  if (init?.body instanceof FormData) {
    headers.delete("Content-Type");
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (res.status === 403) throw new Error("Admin access required");
  if (res.status === 401) throw new Error("Authentication required");
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    throw new Error(`${path} failed (${res.status}): ${msg}`);
  }
  if (res.status === 204) return null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) return res.json();
  return null;
}

export type AdminDashboard = {
  voices: number;
  categories: number;
  collections: number;
  highlights: number;
  models_count: number;
  generations: number;
  model_status: Record<string, { loaded: boolean; error: string | null }>;
  admin: {
    id: string;
    email: string;
    labels: string[];
    is_super_admin: boolean;
  };
};

export type AdminAnalytics = {
  range: { days: number; since: string };
  summary: {
    voices: number;
    published_voices: number;
    tokens: number;
    generations: number;
    completed_generations: number;
    failed_generations: number;
    failure_rate: number;
    favorites: number;
    page_views: number;
    unique_users: number;
    workspaces: number;
    api_calls: number;
    api_tokens: number;
    api_failures: number;
    api_success_rate: number;
    api_key_calls: number;
    api_keys: number;
    avg_api_generation_seconds: number | null;
    avg_api_audio_seconds: number | null;
  };
  daily_usage: Array<{
    date: string;
    tokens: number;
    generations: number;
    failed: number;
    api_calls?: number;
  }>;
  request_performance: Array<{
    source: string;
    endpoint: string;
    auth_method: string;
    calls: number;
    tokens: number;
    completed: number;
    failed: number;
    avg_generation_seconds: number | null;
    avg_audio_seconds: number | null;
    last_used_at: string | null;
  }>;
  voice_performance: Array<{
    voice_id: string;
    name: string;
    voice_type: string;
    language: string;
    accent: string;
    published: boolean;
    trending: boolean;
    verified: boolean;
    generations: number;
    tokens: number;
    completed: number;
    failed: number;
    avg_generation_seconds: number | null;
    avg_audio_seconds: number | null;
    last_used_at: string | null;
    favorites: number;
    favorite_rate: number;
  }>;
  page_performance: Array<{
    path: string;
    views: number;
    events: number;
    favorites: number;
    voice_previews: number;
    unique_users: number;
    unique_sessions: number;
    avg_load_ms: number | null;
  }>;
  workspace_usage: Array<{
    workspace_id: string;
    workspace_name: string;
    tokens: number;
    generations: number;
    failed: number;
    users: number;
  }>;
  recent_failures: Array<{
    id: string;
    voice_id: string;
    workspace_id: string | null;
    status: string;
    tokens: number;
    error: string | null;
    created_at: string;
  }>;
  recent_events: Array<{
    path: string;
    event_type: string;
    voice_id: string | null;
    user_id: string | null;
    created_at: string;
  }>;
};

export type AdminVoice = {
  id: string;
  name: string;
  description: string;
  voice_type: string;
  gender: string;
  accent: string;
  language: string;
  tags: string[];
  published: boolean;
  sort_order: number;
  trending: boolean;
  verified: boolean;
  ref_text: string;
  ref_audio_path: string | null;
  preview_audio_path: string | null;
  avatar_palette: string[];
  avatar_icon: string;
  avatar_image_url: string | null;
  usage: {
    usage_count: number;
    usage_30d: number;
    usage_tokens: number;
    last_used_at: string | null;
  };
};

export type AdminVoiceFolderCandidate = {
  folder: string;
  voice_id: string;
  name: string;
  ref_audio_path: string | null;
  preview_audio_path: string | null;
  description: string;
  voice_type: string;
  gender: string;
  accent: string;
  language: string;
  tags: string[];
  ref_text: string;
  file_count: number;
  already_imported: boolean;
};

export type AdminCardBackground = {
  id: string;
  title: string;
  file_path: string;
  image_url: string;
  sort_order: number;
  active: boolean;
  created_at: string;
};

export type AdminFeedback = {
  id: string;
  user_id: string | null;
  workspace_id: string | null;
  user_email: string;
  author_role: "user" | "admin" | string;
  category: string;
  subject: string;
  message: string;
  status: string;
  admin_response: string;
  admin_user_id: string | null;
  created_at: string;
  updated_at: string;
};

export type AdminAnnouncement = {
  id: string;
  category: string;
  audience: "all" | "user" | "workspace" | "admin" | string;
  target_user_id: string | null;
  target_email: string;
  target_workspace_id: string | null;
  title: string;
  body: string;
  action_url: string;
  image_url: string | null;
  overlay_text: string;
  created_by: string;
  delivered_count: number;
  created_at: string;
};

export type AdminTemplate = {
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
  published: boolean;
};

export type AdminPromoSpeech = {
  id: string;
  title: string;
  filename: string;
  size_bytes: number;
  audio_url: string;
};

export type AdminPromoCardConfig = {
  id: string;
  speech_id: string;
  audio_url?: string;
  title: string;
  subtitle: string;
  bullets: string[];
  cta_label: string;
  cta_href: string;
  ctas: Array<{ label: string; href: string }>;
  orb_palette: string[];
  orb_design: string;
  active: boolean;
  sort_order: number;
};

export async function adminDashboard(): Promise<AdminDashboard> {
  return adminFetch("/api/admin/dashboard");
}

export async function adminAssistantChat(
  message: string,
  history: Array<{ role: "admin" | "assistant"; text: string }> = [],
  pageContext?: { path: string; title: string; visible_text: string }
): Promise<{
  reply: string;
  voice_id: string;
  tts_text: string;
  context: {
    voices: number;
    published_voices: number;
    templates: number;
    published_templates: number;
    categories: number;
    published_categories: number;
    collections: number;
    published_collections: number;
    highlights: number;
    active_highlights: number;
    models: number;
    enabled_models: number;
    docs: number;
    published_docs: number;
    plans: number;
    active_plans: number;
    generations: number;
    failed_generations: number;
    open_feedback: number;
    known_users: number;
    known_user_emails: number;
    workspaces: number;
    raw_workspace_rows: number;
    personal_workspaces: number;
    team_workspaces: number;
    users: Array<{
      user_id: string;
      email: string;
      roles: string[];
      workspace_ids: string[];
    }>;
    voice_list: Array<{ id: string; name: string; published: boolean }>;
    template_list: Array<{
      id: string;
      title: string;
      blurb: string;
      voice_id: string | null;
      published: boolean;
    }>;
    category_list: Array<{ id: string; title: string; published: boolean }>;
    collection_list: Array<{ id: string; title: string; published: boolean }>;
    doc_list: Array<{
      slug: string;
      title: string;
      group: string;
      published: boolean;
    }>;
    plan_list: Array<{
      id: string;
      name: string;
      active: boolean;
      monthly_char_quota: number;
      price_monthly_cents: number | null;
      price_annual_cents: number | null;
      tagline: string;
    }>;
    workspace_list: Array<{
      name: string;
      personal: boolean;
      workspace_ids: string[];
      owner_user_ids: string[];
    }>;
    live_search_results: Array<{
      kind: string;
      title: string;
      detail: string;
      href: string;
    }>;
    database_inventory: {
      entity_counts: Array<{ entity: string; table: string; count: number }>;
      matches: Array<{
        entity: string;
        table: string;
        title: string;
        detail: string;
      }>;
      searched_terms: string;
    };
    live_search_scope: string;
  };
  action_executed: {
    type: string;
    feedback_id?: string;
    old_status?: string;
    new_status?: string;
  } | null;
}> {
  return adminFetch("/api/admin/assistant/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message,
      history: history.slice(-8),
      page_context: pageContext,
    }),
  });
}

export async function adminAnalytics(days = 30): Promise<AdminAnalytics> {
  return adminFetch(`/api/admin/analytics?days=${days}&_=${Date.now()}`, {
    cache: "no-store",
  });
}

export async function adminHealth() {
  return adminFetch("/api/admin/health");
}

export async function adminListVoices(): Promise<AdminVoice[]> {
  const data = await adminFetch("/api/admin/voices");
  return data.voices;
}

export async function adminListVoiceFolders(): Promise<AdminVoiceFolderCandidate[]> {
  const data = await adminFetch("/api/admin/voice-folders");
  return data.folders;
}

export async function adminCreateVoice(form: FormData) {
  return adminFetch("/api/admin/voices", { method: "POST", body: form });
}

export async function adminUpdateVoice(id: string, form: FormData) {
  return adminFetch(`/api/admin/voices/${id}`, { method: "PATCH", body: form });
}

export async function adminDeleteVoice(id: string) {
  return adminFetch(`/api/admin/voices/${id}`, { method: "DELETE" });
}

export async function adminListCardBackgrounds(): Promise<AdminCardBackground[]> {
  const data = await adminFetch("/api/admin/card-backgrounds");
  return data.backgrounds;
}

export async function adminGetPromoCard(): Promise<{
  config: AdminPromoCardConfig;
  cards: AdminPromoCardConfig[];
  speeches: AdminPromoSpeech[];
}> {
  return adminFetch("/api/admin/promo-card");
}

export async function adminSavePromoCard(body: {
  cards: AdminPromoCardConfig[];
}) {
  return adminFetch("/api/admin/promo-card", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function adminCreateCardBackground(form: FormData) {
  return adminFetch("/api/admin/card-backgrounds", { method: "POST", body: form });
}

export async function adminGenerateCardBackgrounds(form: FormData) {
  return adminFetch("/api/admin/card-backgrounds/generate", {
    method: "POST",
    body: form,
  });
}

export async function adminUpdateCardBackground(id: string, form: FormData) {
  return adminFetch(`/api/admin/card-backgrounds/${id}`, {
    method: "PATCH",
    body: form,
  });
}

export async function adminDeleteCardBackground(id: string) {
  return adminFetch(`/api/admin/card-backgrounds/${id}`, { method: "DELETE" });
}

export async function adminListCategories() {
  const data = await adminFetch("/api/admin/categories");
  return data.categories as Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    sort_order: number;
    published: boolean;
    voice_ids: string[];
  }>;
}

export async function adminSaveCategory(
  body: Record<string, unknown>,
  id?: string
) {
  if (id) {
    return adminFetch(`/api/admin/categories/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  return adminFetch("/api/admin/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function adminDeleteCategory(id: string) {
  return adminFetch(`/api/admin/categories/${id}`, { method: "DELETE" });
}

export async function adminListCollections() {
  const data = await adminFetch("/api/admin/collections");
  return data.collections;
}

export async function adminSaveCollection(
  body: Record<string, unknown>,
  id?: string
) {
  if (id) {
    return adminFetch(`/api/admin/collections/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  return adminFetch("/api/admin/collections", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function adminDeleteCollection(id: string) {
  return adminFetch(`/api/admin/collections/${id}`, { method: "DELETE" });
}

export async function adminListHighlights() {
  const data = await adminFetch("/api/admin/highlights");
  return data.highlights;
}

export async function adminSaveHighlight(
  body: Record<string, unknown>,
  id?: string
) {
  if (id) {
    return adminFetch(`/api/admin/highlights/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  return adminFetch("/api/admin/highlights", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function adminDeleteHighlight(id: string) {
  return adminFetch(`/api/admin/highlights/${id}`, { method: "DELETE" });
}

export async function adminListTemplates(): Promise<AdminTemplate[]> {
  const data = await adminFetch("/api/admin/templates");
  return data.templates;
}

export async function adminSaveTemplate(
  body: Record<string, unknown>,
  id?: string
) {
  if (id) {
    return adminFetch(`/api/admin/templates/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  return adminFetch("/api/admin/templates", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function adminDeleteTemplate(id: string) {
  return adminFetch(`/api/admin/templates/${id}`, { method: "DELETE" });
}

export async function adminUploadTemplateImage(id: string, image: File) {
  const form = new FormData();
  form.set("image", image);
  return adminFetch(`/api/admin/templates/${id}/image`, {
    method: "POST",
    body: form,
  });
}

export async function adminGenerateTemplateImage(id: string, palette = 0) {
  const form = new FormData();
  form.set("palette", String(palette));
  return adminFetch(`/api/admin/templates/${id}/generate-image`, {
    method: "POST",
    body: form,
  });
}

export async function adminListModels() {
  const data = await adminFetch("/api/admin/models");
  return data.models;
}

export async function adminSaveModel(
  body: Record<string, unknown>,
  id?: string
) {
  if (id) {
    return adminFetch(`/api/admin/models/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  return adminFetch("/api/admin/models", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// --- Docs (documentation CMS) ---------------------------------------------
export type AdminDocBlock = { type: string; [k: string]: unknown };
export type AdminDocSummary = {
  id: string;
  slug: string;
  title: string;
  description: string;
  group: string;
  icon: string;
  sort_order: number;
  published: boolean;
  block_count: number;
  updated_at: string | null;
};
export type AdminDoc = AdminDocSummary & { blocks: AdminDocBlock[] };

export async function adminListDocs(): Promise<{ docs: AdminDocSummary[]; groups: string[] }> {
  return adminFetch("/api/admin/docs");
}

export async function adminGetDoc(id: string): Promise<AdminDoc> {
  return adminFetch(`/api/admin/docs/${id}`);
}

export async function adminSaveDoc(
  body: Record<string, unknown>,
  id?: string
): Promise<AdminDoc> {
  if (id) {
    return adminFetch(`/api/admin/docs/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  return adminFetch("/api/admin/docs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function adminDeleteDoc(id: string) {
  return adminFetch(`/api/admin/docs/${id}`, { method: "DELETE" });
}

export async function adminReorderDocs(order: string[]) {
  return adminFetch("/api/admin/docs/reorder", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ order }),
  });
}

// --- TTS page config -------------------------------------------------------
export async function adminGetTtsConfig(): Promise<{
  config: Record<string, unknown>;
  defaults: Record<string, unknown>;
}> {
  return adminFetch("/api/admin/tts-config");
}

export async function adminSaveTtsConfig(config: Record<string, unknown>) {
  return adminFetch("/api/admin/tts-config", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });
}

// --- Legal documents -------------------------------------------------------
export type AdminLegalSummary = {
  id: string;
  slug: string;
  title: string;
  sort_order: number;
  published: boolean;
  updated_at: string | null;
};
export type AdminLegal = AdminLegalSummary & { body_md: string };

export async function adminListLegal(): Promise<{ docs: AdminLegalSummary[] }> {
  return adminFetch("/api/admin/legal");
}
export async function adminGetLegal(id: string): Promise<AdminLegal> {
  return adminFetch(`/api/admin/legal/${id}`);
}
export async function adminSaveLegal(
  body: Record<string, unknown>,
  id?: string
): Promise<AdminLegal> {
  if (id) {
    return adminFetch(`/api/admin/legal/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  return adminFetch("/api/admin/legal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
export async function adminDeleteLegal(id: string) {
  return adminFetch(`/api/admin/legal/${id}`, { method: "DELETE" });
}

export async function adminDeleteModel(id: string) {
  return adminFetch(`/api/admin/models/${id}`, { method: "DELETE" });
}

export async function adminListPlans() {
  const data = await adminFetch("/api/admin/plans");
  return data.plans;
}

export async function adminUpdatePlan(
  id: string,
  body: Record<string, unknown>
) {
  return adminFetch(`/api/admin/plans/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function adminListGenerations(limit = 100) {
  const data = await adminFetch(`/api/admin/generations?limit=${limit}`);
  return data.generations;
}

export async function adminListFeedback(status = "all"): Promise<{
  feedback: AdminFeedback[];
  statuses: string[];
  categories: string[];
}> {
  return adminFetch(`/api/admin/feedback?status=${encodeURIComponent(status)}`);
}

export async function adminCreateFeedback(body: {
  category: string;
  subject: string;
  message: string;
  target_user_id?: string;
  target_workspace_id?: string;
}): Promise<AdminFeedback> {
  const data = await adminFetch("/api/admin/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return data.feedback;
}

export async function adminUpdateFeedback(
  id: string,
  body: { status?: string; admin_response?: string }
): Promise<AdminFeedback> {
  const data = await adminFetch(`/api/admin/feedback/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return data.feedback;
}

export async function adminDeleteFeedback(id: string): Promise<void> {
  await adminFetch(`/api/admin/feedback/${id}`, { method: "DELETE" });
}

export async function adminListAnnouncements(limit = 100): Promise<{
  announcements: AdminAnnouncement[];
  categories: string[];
  audiences: string[];
}> {
  return adminFetch(`/api/admin/announcements?limit=${limit}`);
}

export async function adminCreateAnnouncement(
  form: FormData
): Promise<AdminAnnouncement> {
  const data = await adminFetch("/api/admin/announcements", {
    method: "POST",
    body: form,
  });
  return data.announcement;
}

export async function adminListUsers() {
  const data = await adminFetch("/api/admin/users");
  return data.users;
}

export async function adminListAudit(limit = 100) {
  const data = await adminFetch(`/api/admin/audit?limit=${limit}`);
  return data.audit;
}

export async function adminGetSettings(): Promise<Record<string, string>> {
  const data = await adminFetch("/api/admin/settings");
  return data.settings;
}

export async function adminPutSetting(key: string, value: string) {
  return adminFetch(`/api/admin/settings/${key}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ value }),
  });
}

export function settingEnabled(settings: Record<string, string>, key: string) {
  return ["1", "true", "yes", "on", "enabled"].includes(
    String(settings[key] ?? "").trim().toLowerCase()
  );
}
