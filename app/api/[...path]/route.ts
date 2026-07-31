import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "content-encoding",
  "content-length",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

function normalizeUrl(url: string) {
  return url.replace(/\/+$/, "");
}

function backendCandidates() {
  return Array.from(
    new Set(
      [
        process.env.SONARA_API_FALLBACK_URL,
        process.env.SONARA_API_URL,
        process.env.SONARA_API_PROXY_URL,
        process.env.SONARA_API_BASE,
        "http://localhost:8003",
      ]
        .filter(Boolean)
        .map((url) => normalizeUrl(String(url)))
    )
  );
}

function forwardedHeaders(req: NextRequest) {
  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });
  headers.set("X-Forwarded-Host", req.nextUrl.host);
  headers.set("X-Forwarded-Proto", req.nextUrl.protocol.replace(":", ""));
  return headers;
}

function responseHeaders(res: Response) {
  const headers = new Headers();
  res.headers.forEach((value, key) => {
    if (!HOP_BY_HOP_HEADERS.has(key.toLowerCase())) {
      headers.set(key, value);
    }
  });
  if (!headers.has("cache-control")) {
    headers.set("Cache-Control", "no-store");
  }
  return headers;
}

async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const joinedPath = path.join("/");
  const apiPath =
    joinedPath.startsWith("api/") || joinedPath.startsWith("v1/")
      ? `/${joinedPath}${req.nextUrl.search}`
      : `/api/${joinedPath}${req.nextUrl.search}`;
  const body =
    req.method === "GET" || req.method === "HEAD"
      ? undefined
      : await req.arrayBuffer();

  let lastError = "Sonara API proxy failed";
  for (const baseUrl of backendCandidates()) {
    try {
      const headers = forwardedHeaders(req);
      const res = await fetch(`${baseUrl}${apiPath}`, {
        method: req.method,
        headers,
        body,
        cache: "no-store",
        redirect: "manual",
      });
      return new NextResponse(res.body, {
        status: res.status,
        statusText: res.statusText,
        headers: responseHeaders(res),
      });
    } catch (error) {
      lastError = error instanceof Error ? error.message : lastError;
    }
  }

  return NextResponse.json({ error: lastError }, { status: 502 });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
