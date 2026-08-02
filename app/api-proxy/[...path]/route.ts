import type { NextRequest } from "next/server";

import { handleDirectRead } from "@/lib/server/direct-reads";
import {
  GET as proxyGet,
  POST,
  PUT,
  PATCH,
  DELETE,
  HEAD,
} from "../../api/[...path]/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Read endpoints (history, usage, …) are served directly from Supabase + R2 so
// they never touch the home-PC tunnel. Everything else — and TTS generation in
// particular — still forwards to the backend via the proxy.
export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  const { path } = await ctx.params;
  const direct = await handleDirectRead(req, path);
  if (direct) return direct;
  return proxyGet(req, ctx);
}

export { POST, PUT, PATCH, DELETE, HEAD };
