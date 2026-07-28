/**
 * Public docs client. Reads the CMS-authored documentation (nav + articles)
 * from the backend. No auth — docs are public.
 */

// Mirror the admin client's local-dev resolution: in local dev the live backend
// runs on :8003 (the :8002 process is a stale/proxy target), so rewrite it.
const RAW_API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002";
const API_BASE =
  RAW_API_BASE === "http://localhost:8002" ? "http://localhost:8003" : RAW_API_BASE;

export type DocBlock = { type: string; [k: string]: unknown };

export type DocNavItem = {
  slug: string;
  title: string;
  description: string;
  icon: string;
};
export type DocNavGroup = { title: string; items: DocNavItem[] };

export type DocArticle = {
  slug: string;
  title: string;
  description: string;
  group: string;
  icon: string;
  blocks: DocBlock[];
};

export async function fetchDocsNav(): Promise<DocNavGroup[]> {
  const res = await fetch(`${API_BASE}/api/docs`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load docs nav (${res.status})`);
  return (await res.json()).groups as DocNavGroup[];
}

export async function fetchDoc(slug: string): Promise<DocArticle> {
  const res = await fetch(`${API_BASE}/api/docs/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  if (res.status === 404) throw new Error("not-found");
  if (!res.ok) throw new Error(`Failed to load article (${res.status})`);
  return (await res.json()) as DocArticle;
}

/** Flatten nav groups into ordered links for prev/next paging. */
export function flatten(groups: DocNavGroup[]): DocNavItem[] {
  return groups.flatMap((g) => g.items);
}

export function adjacentTo(
  groups: DocNavGroup[],
  slug: string
): { prev?: DocNavItem; next?: DocNavItem } {
  const flat = flatten(groups);
  const i = flat.findIndex((l) => l.slug === slug);
  if (i === -1) return {};
  return { prev: flat[i - 1], next: flat[i + 1] };
}
