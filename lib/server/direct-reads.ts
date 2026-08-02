/**
 * Direct reads — serve dashboard read endpoints straight from Supabase + R2,
 * bypassing the home-PC API/tunnel. Runs in Vercel serverless (Node), next to
 * Supabase. Only the TTS generation path stays on the tunnel.
 *
 * Security mirrors the FastAPI backend:
 *  - verify the caller's Appwrite session JWT (GET {endpoint}/account),
 *  - resolve the active workspace from X-Workspace-Id (default = personal = userId),
 *    checking workspace_members for shared workspaces,
 *  - scope every query to that workspace.
 *
 * Required server env on Vercel:
 *   SUPABASE_DB_URL   -> Supabase TRANSACTION pooler (port 6543) connection string
 *   R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_BUCKET_PRIVATE
 *   NEXT_PUBLIC_APPWRITE_ENDPOINT, NEXT_PUBLIC_APPWRITE_PROJECT_ID (already set)
 */

import { Pool } from "pg";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

// --- Supabase Postgres (transaction pooler; serverless-friendly) -----------
let _pool: Pool | null = null;
function pool(): Pool {
  if (!_pool) {
    const url = process.env.SUPABASE_DB_URL || "";
    if (!url) throw new HttpError(503, "SUPABASE_DB_URL not configured");
    _pool = new Pool({
      connectionString: url,
      max: 3,
      idleTimeoutMillis: 10_000,
      // Supabase requires TLS; skip CA verification to avoid bundling the cert.
      ssl: { rejectUnauthorized: false },
    });
  }
  return _pool;
}

// --- R2 presigning ---------------------------------------------------------
let _s3: S3Client | null = null;
function s3(): S3Client {
  if (!_s3) {
    _s3 = new S3Client({
      region: "auto",
      endpoint: process.env.R2_ENDPOINT,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || "",
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "",
      },
    });
  }
  return _s3;
}
async function presign(key: string, expires = 3600): Promise<string> {
  const bucket = key.startsWith("private/")
    ? process.env.R2_BUCKET_PRIVATE || ""
    : process.env.R2_BUCKET || "";
  return getSignedUrl(s3(), new GetObjectCommand({ Bucket: bucket, Key: key }), {
    expiresIn: expires,
  });
}

// --- Appwrite JWT verification (short-cached, like the backend) ------------
type Identity = { userId: string; isAdmin: boolean };
const jwtCache = new Map<string, { id: Identity; exp: number }>();
async function verifyJwt(req: Request): Promise<Identity> {
  const authz = req.headers.get("authorization") || "";
  const token = authz.startsWith("Bearer ") ? authz.slice(7).trim() : "";
  if (!token) throw new HttpError(401, "Authentication required");

  const now = Date.now();
  const cached = jwtCache.get(token);
  if (cached && cached.exp > now) return cached.id;

  const endpoint = (process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || "").replace(/\/+$/, "");
  const project = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || "";
  const res = await fetch(`${endpoint}/account`, {
    headers: { "X-Appwrite-Project": project, "X-Appwrite-JWT": token },
  });
  if (res.status === 401) throw new HttpError(401, "Invalid or expired session");
  if (!res.ok) throw new HttpError(res.status === 403 ? 503 : 401, "Unable to verify session");
  const data = (await res.json()) as { $id?: string; id?: string; labels?: unknown };
  const userId = String(data.$id || data.id || "");
  if (!userId) throw new HttpError(401, "Invalid session payload");
  const labels = Array.isArray(data.labels) ? data.labels.map((x) => String(x).toLowerCase()) : [];
  const isAdmin = labels.includes("admin") || labels.includes("superadmin") || labels.includes("super_admin");
  const id: Identity = { userId, isAdmin };
  jwtCache.set(token, { id, exp: now + 60_000 });
  return id;
}

// --- Workspace resolution (mirrors resolve_workspace) ----------------------
async function resolveWorkspaceId(req: Request, userId: string): Promise<string> {
  const requested = (req.headers.get("x-workspace-id") || "").trim();
  if (!requested || requested === userId) return userId; // personal workspace
  const { rows } = await pool().query(
    "SELECT 1 FROM workspace_members WHERE workspace_id=$1 AND user_id=$2 LIMIT 1",
    [requested, userId],
  );
  if (rows.length === 0) throw new HttpError(403, "You are not a member of this workspace");
  return requested;
}

function isoUtc(v: unknown): string {
  if (!v) return "";
  const d = v instanceof Date ? v : new Date(String(v));
  return isNaN(d.getTime()) ? "" : d.toISOString();
}

async function audioUrl(audioPath: string | null, id: string): Promise<string | null> {
  if (!audioPath) return null;
  if (audioPath.startsWith("private/") || audioPath.startsWith("public/")) {
    return presign(audioPath);
  }
  // Pre-migration/local path — fall back to the (tunnelled) file endpoint.
  return `/api-proxy/api/me/generations/${id}/audio`;
}

// --- Endpoint handlers -----------------------------------------------------
async function meGenerations(req: Request): Promise<Response> {
  const { userId } = await verifyJwt(req);
  const wsId = await resolveWorkspaceId(req, userId);
  const url = new URL(req.url);
  const limit = Math.max(1, Math.min(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 200));
  const { rows } = await pool().query(
    `SELECT id, voice_id, model_id, text, char_count, duration_seconds, status,
            created_at, card_background_id, audio_path
       FROM generations
      WHERE workspace_id = $1
      ORDER BY created_at DESC
      LIMIT $2`,
    [wsId, limit],
  );
  const generations = await Promise.all(
    rows.map(async (r) => ({
      id: r.id,
      voice_id: r.voice_id,
      model_id: r.model_id,
      text: r.text,
      char_count: r.char_count,
      duration_seconds: r.duration_seconds,
      status: r.status,
      created_at: isoUtc(r.created_at),
      card_background_id: r.card_background_id,
      audio_url: await audioUrl(r.audio_path, r.id),
    })),
  );
  return json({ generations });
}

async function meUsage(req: Request): Promise<Response> {
  const { userId } = await verifyJwt(req);
  const wsId = await resolveWorkspaceId(req, userId);
  const ym = new Date().toISOString().slice(0, 7); // YYYY-MM (UTC)

  const usage = await pool().query(
    "SELECT chars_used FROM usage_monthly WHERE workspace_id=$1 AND year_month=$2 LIMIT 1",
    [wsId, ym],
  );
  const charsUsed = usage.rows[0]?.chars_used ?? 0;

  // Active/trialing subscription's plan, else the free plan, else synthetic free.
  const active = await pool().query(
    `SELECT p.id, p.name, p.monthly_char_quota
       FROM subscriptions s JOIN plans p ON p.id = s.plan_id
      WHERE s.workspace_id = $1 AND s.status IN ('active','trialing') AND p.active = true
      ORDER BY s.updated_at DESC LIMIT 1`,
    [wsId],
  );
  let plan = active.rows[0];
  if (!plan) {
    const free = await pool().query(
      "SELECT id, name, monthly_char_quota FROM plans WHERE is_free = true AND active = true ORDER BY sort_order LIMIT 1",
    );
    plan = free.rows[0];
  }
  if (!plan) plan = { id: "free", name: "Free", monthly_char_quota: 50000 };

  return json({
    year_month: ym,
    chars_used: charsUsed,
    chars_quota: plan.monthly_char_quota,
    plan_id: plan.id,
    plan_name: plan.name,
  });
}

async function meFavorites(req: Request): Promise<Response> {
  const { userId } = await verifyJwt(req);
  const wsId = await resolveWorkspaceId(req, userId);
  const { rows } = await pool().query(
    `SELECT voice_id, created_at FROM voice_favorites
      WHERE workspace_id = $1 AND user_id = $2
      ORDER BY created_at DESC`,
    [wsId, userId],
  );
  return json({
    voice_ids: rows.map((r) => r.voice_id),
    favorites: rows.map((r) => ({ voice_id: r.voice_id, created_at: isoUtc(r.created_at) })),
  });
}

async function meNotifications(req: Request): Promise<Response> {
  const { userId, isAdmin } = await verifyJwt(req);
  const url = new URL(req.url);
  const limit = Math.max(1, Math.min(parseInt(url.searchParams.get("limit") || "30", 10) || 30, 100));
  // audience='user' for me; admins also see audience='admin'. (mirrors backend)
  const where = isAdmin
    ? "((audience = 'user' AND user_id = $1) OR audience = 'admin')"
    : "(audience = 'user' AND user_id = $1)";
  const { rows } = await pool().query(
    `SELECT id, audience, kind, category, title, body, action_url, image_path,
            overlay_text, announcement_id, feedback_id, read_at, created_at
       FROM in_app_notifications
      WHERE ${where}
      ORDER BY created_at DESC
      LIMIT $2`,
    [userId, limit],
  );
  const notifications = rows.map((r) => ({
    id: r.id,
    audience: r.audience,
    kind: r.kind,
    category: r.category || r.kind || "general",
    title: r.title,
    body: r.body,
    action_url: r.action_url,
    // Served by the image redirect below (Vercel -> R2), still same-origin path.
    image_url:
      r.announcement_id && r.image_path
        ? `/api-proxy/api/announcements/${r.announcement_id}/image`
        : null,
    overlay_text: r.overlay_text || "",
    announcement_id: r.announcement_id,
    feedback_id: r.feedback_id,
    read_at: r.read_at ? isoUtc(r.read_at) : null,
    created_at: isoUtc(r.created_at),
  }));
  return json({
    notifications,
    unread: notifications.filter((n) => n.read_at === null).length,
  });
}

async function planForWorkspace(wsId: string) {
  const active = await pool().query(
    `SELECT p.id, p.name, p.monthly_char_quota, p.is_free
       FROM subscriptions s JOIN plans p ON p.id = s.plan_id
      WHERE s.workspace_id = $1 AND s.status IN ('active','trialing') AND p.active = true
      ORDER BY s.updated_at DESC LIMIT 1`,
    [wsId],
  );
  if (active.rows[0]) return active.rows[0];
  const free = await pool().query(
    "SELECT id, name, monthly_char_quota, is_free FROM plans WHERE is_free = true AND active = true ORDER BY sort_order LIMIT 1",
  );
  return free.rows[0] || { id: "free", name: "Free", monthly_char_quota: 50000, is_free: true };
}

async function meBilling(req: Request): Promise<Response> {
  const { userId } = await verifyJwt(req);
  const wsId = await resolveWorkspaceId(req, userId);
  const ym = new Date().toISOString().slice(0, 7);

  const plan = await planForWorkspace(wsId);
  const usageRow = await pool().query(
    "SELECT chars_used, year_month FROM usage_monthly WHERE workspace_id=$1 AND year_month=$2 LIMIT 1",
    [wsId, ym],
  );
  const wsRow = await pool().query(
    "SELECT topup_char_balance FROM workspaces WHERE id=$1 LIMIT 1",
    [wsId],
  );
  // Active/trialing sub first, else the most recent one.
  const subRow = await pool().query(
    `SELECT s.*, p.name AS plan_name
       FROM subscriptions s LEFT JOIN plans p ON p.id = s.plan_id
      WHERE s.workspace_id = $1
      ORDER BY (s.status IN ('active','trialing')) DESC, s.updated_at DESC
      LIMIT 1`,
    [wsId],
  );
  const s = subRow.rows[0];
  const subscription = s
    ? {
        id: s.id,
        status: s.status,
        plan_id: s.plan_id,
        plan_name: s.plan_name || s.plan_id,
        plan_type: s.plan_type || s.plan_id,
        interval: s.interval || "month",
        polar_subscription_id: s.polar_subscription_id,
        polar_checkout_id: s.polar_checkout_id,
        activation_date: s.activation_date ? isoUtc(s.activation_date) : null,
        expiration_date: s.expiration_date ? isoUtc(s.expiration_date) : null,
        current_period_start: s.current_period_start ? isoUtc(s.current_period_start) : null,
        current_period_end: s.current_period_end ? isoUtc(s.current_period_end) : null,
        cancel_at_period_end: !!s.cancel_at_period_end,
      }
    : null;

  return json({
    plan: {
      id: plan.id,
      name: plan.name,
      monthly_char_quota: plan.monthly_char_quota,
      is_free: !!plan.is_free,
    },
    usage: {
      year_month: usageRow.rows[0]?.year_month || ym,
      chars_used: usageRow.rows[0]?.chars_used ?? 0,
      chars_quota: plan.monthly_char_quota,
      topup_balance: wsRow.rows[0]?.topup_char_balance ?? 0,
    },
    subscription,
    polar_configured: true,
  });
}

// --- Public image assets: redirect straight to R2 (no auth, no tunnel) ------
const IMAGE_ROUTES: { re: RegExp; table: string; col: string }[] = [
  { re: /^api\/card-backgrounds\/([^/]+)\/image$/, table: "card_backgrounds", col: "file_path" },
  { re: /^api\/voices\/([^/]+)\/avatar$/, table: "voices", col: "avatar_image_path" },
  { re: /^api\/voices\/([^/]+)\/preview$/, table: "voices", col: "preview_audio_path" },
  { re: /^api\/templates\/([^/]+)\/image$/, table: "script_templates", col: "image_path" },
  { re: /^api\/announcements\/([^/]+)\/image$/, table: "announcements", col: "image_path" },
];

async function maybeImageRedirect(route: string): Promise<Response | null> {
  for (const { re, table, col } of IMAGE_ROUTES) {
    const m = route.match(re);
    if (!m) continue;
    // table/col are from this fixed list (not user input) — safe to interpolate.
    const { rows } = await pool().query(`SELECT ${col} AS key FROM ${table} WHERE id = $1 LIMIT 1`, [m[1]]);
    const key: string | undefined = rows[0]?.key;
    if (!key || !(key.startsWith("public/") || key.startsWith("private/"))) return null; // fall through
    const base = process.env.R2_PUBLIC_BASE_URL;
    const target =
      base && key.startsWith("public/")
        ? `${base.replace(/\/+$/, "")}/${key}`
        : await presign(key);
    return new Response(null, { status: 302, headers: { location: target, "cache-control": "no-store" } });
  }
  return null;
}

// --- Router ----------------------------------------------------------------
// Returns a Response for a supported GET read, or null to fall through to the
// tunnel proxy. Any unexpected error also falls through (degrade, don't break).
export async function handleDirectRead(req: Request, path: string[]): Promise<Response | null> {
  if (req.method !== "GET") return null;
  if (!process.env.SUPABASE_DB_URL) return null; // not configured -> use tunnel
  const route = path.join("/");
  const handlers: Record<string, (r: Request) => Promise<Response>> = {
    "api/me/generations": meGenerations,
    "api/me/usage": meUsage,
    "api/me/favorites": meFavorites,
    "api/me/notifications": meNotifications,
    "api/me/billing": meBilling,
  };
  try {
    const img = await maybeImageRedirect(route);
    if (img) return img;
    const handler = handlers[route];
    if (!handler) return null;
    return await handler(req);
  } catch (err) {
    if (err instanceof HttpError) return json({ detail: err.message }, err.status);
    console.error("[direct-read] fell through:", route, err);
    return null; // unexpected -> let the tunnel proxy try
  }
}
