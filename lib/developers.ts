"use client";

import { getApiJwt } from "./auth";

/**
 * Typed client for the Sonara developer platform (env vars, webhooks, alerts,
 * analytics, request log). Carries the Appwrite JWT + active workspace header
 * so the backend scopes everything to the current workspace.
 */
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002";

async function headers(json = false): Promise<Record<string, string>> {
  const h: Record<string, string> = {};
  const jwt = await getApiJwt();
  if (!jwt) throw new Error("Not signed in");
  h.Authorization = `Bearer ${jwt}`;
  try {
    const ws = localStorage.getItem("sonara.activeWorkspaceId");
    if (ws) h["X-Workspace-Id"] = ws;
  } catch {
    /* ignore */
  }
  if (json) h["Content-Type"] = "application/json";
  return h;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const b = await res.json();
      msg = b.detail || b.message || msg;
    } catch {
      /* ignore */
    }
    throw new Error(`${msg} (${res.status})`);
  }
  return res.json() as Promise<T>;
}

// --- Environment variables -------------------------------------------------
export type EnvVar = { key: string; value: string };
export async function listEnv(): Promise<EnvVar[]> {
  return (await req<{ env: EnvVar[] }>("/api/dev/env", { headers: await headers() })).env;
}
export async function upsertEnv(key: string, value: string): Promise<void> {
  await req("/api/dev/env", {
    method: "PUT",
    headers: await headers(true),
    body: JSON.stringify({ key, value }),
  });
}
export async function deleteEnv(key: string): Promise<void> {
  await req(`/api/dev/env/${encodeURIComponent(key)}`, {
    method: "DELETE",
    headers: await headers(),
  });
}

// --- Webhooks --------------------------------------------------------------
export type Webhook = {
  id: string;
  url: string;
  events: string[];
  enabled: boolean;
  secret: string;
  created_at: string;
};
export type Delivery = {
  id: string;
  event: string;
  status: string;
  status_code: number | null;
  error: string | null;
  created_at: string;
};
export async function listWebhooks(): Promise<{ webhooks: Webhook[]; events: string[] }> {
  return req("/api/dev/webhooks", { headers: await headers() });
}
export async function createWebhook(url: string, events: string[]): Promise<Webhook> {
  return req("/api/dev/webhooks", {
    method: "POST",
    headers: await headers(true),
    body: JSON.stringify({ url, events }),
  });
}
export async function updateWebhook(
  id: string,
  patch: { url?: string; events?: string[]; enabled?: boolean }
): Promise<void> {
  await req(`/api/dev/webhooks/${id}`, {
    method: "PATCH",
    headers: await headers(true),
    body: JSON.stringify(patch),
  });
}
export async function deleteWebhook(id: string): Promise<void> {
  await req(`/api/dev/webhooks/${id}`, { method: "DELETE", headers: await headers() });
}
export async function testWebhook(
  id: string
): Promise<{ status: string; status_code: number | null; error: string | null }> {
  return req(`/api/dev/webhooks/${id}/test`, { method: "POST", headers: await headers() });
}
export async function webhookDeliveries(id: string): Promise<Delivery[]> {
  return (
    await req<{ deliveries: Delivery[] }>(`/api/dev/webhooks/${id}/deliveries`, {
      headers: await headers(),
    })
  ).deliveries;
}

// --- Alerts ----------------------------------------------------------------
export type Alert = {
  id: string;
  kind: string;
  threshold_pct: number;
  channel: string;
  enabled: boolean;
};
export async function listAlerts(): Promise<{ alerts: Alert[]; kinds: string[] }> {
  return req("/api/dev/alerts", { headers: await headers() });
}
export async function createAlert(
  kind: string,
  threshold_pct: number,
  channel: string
): Promise<Alert> {
  return req("/api/dev/alerts", {
    method: "POST",
    headers: await headers(true),
    body: JSON.stringify({ kind, threshold_pct, channel, enabled: true }),
  });
}
export async function updateAlert(
  id: string,
  patch: { threshold_pct?: number; channel?: string; enabled?: boolean }
): Promise<void> {
  await req(`/api/dev/alerts/${id}`, {
    method: "PATCH",
    headers: await headers(true),
    body: JSON.stringify(patch),
  });
}
export async function deleteAlert(id: string): Promise<void> {
  await req(`/api/dev/alerts/${id}`, { method: "DELETE", headers: await headers() });
}

// --- Analytics + request log ----------------------------------------------
export type Analytics = {
  total_calls: number;
  total_chars: number;
  success_rate: number;
  series: { date: string; calls: number; chars: number }[];
};
export async function fetchAnalytics(days = 14): Promise<Analytics> {
  return req(`/api/dev/analytics?days=${days}`, { headers: await headers() });
}
export type DevRequest = {
  id: string;
  endpoint: string;
  voice_id: string;
  model_id: string;
  char_count: number;
  status: string;
  duration_seconds: number | null;
  created_at: string;
};
export async function fetchRequests(limit = 50): Promise<DevRequest[]> {
  return (
    await req<{ requests: DevRequest[] }>(`/api/dev/requests?limit=${limit}`, {
      headers: await headers(),
    })
  ).requests;
}

// --- Client-side derivations ----------------------------------------------
// The backend exposes raw generations + per-day totals; the richer analytics
// (HTTP status buckets, latency, top models) are derived here so the pages can
// stay expressive without new endpoints.

/** Map a generation status to the HTTP-style code developers expect to see. */
export function statusCode(status: string): 200 | 400 | 500 {
  const s = (status || "").toLowerCase();
  if (s === "completed" || s === "success" || s === "ok") return 200;
  if (s.includes("invalid") || s.includes("reject") || s.includes("quota")) return 400;
  return 500; // failed / errored generations are server-side
}

export type CodeBucket = { code: string; count: number; color: string };

const CODE_COLOR: Record<number, string> = { 200: "#1baf7a", 400: "#eda100", 500: "#e34948" };

/** Group requests into 2xx / 4xx / 5xx buckets, dropping empty ones. */
export function codeBuckets(rows: DevRequest[]): CodeBucket[] {
  const counts: Record<number, number> = { 200: 0, 400: 0, 500: 0 };
  for (const r of rows) counts[statusCode(r.status)]++;
  return ([200, 400, 500] as const)
    .filter((c) => counts[c] > 0)
    .map((c) => ({ code: String(c), count: counts[c], color: CODE_COLOR[c] }));
}

/** Average latency (seconds) across requests that recorded a duration. */
export function avgLatency(rows: DevRequest[]): number {
  const vals = rows.map((r) => r.duration_seconds).filter((v): v is number => v != null);
  if (vals.length === 0) return 0;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

/** Top called models (nominal), most-frequent first. */
export function topModels(rows: DevRequest[], limit = 5): { label: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.model_id, (counts.get(r.model_id) ?? 0) + 1);
  return [...counts.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}
