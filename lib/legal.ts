/** Public client for the legal/policy documents CMS. */

const RAW_API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8002";
const API_BASE =
  RAW_API_BASE === "http://localhost:8002" ? "http://localhost:8003" : RAW_API_BASE;

export type LegalNavItem = { slug: string; title: string };
export type LegalDoc = {
  slug: string;
  title: string;
  body_md: string;
  updated_at: string | null;
};

export async function fetchLegalNav(): Promise<LegalNavItem[]> {
  const res = await fetch(`${API_BASE}/api/legal`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Failed to load legal nav (${res.status})`);
  return (await res.json()).docs as LegalNavItem[];
}

export async function fetchLegal(slug: string): Promise<LegalDoc> {
  const res = await fetch(`${API_BASE}/api/legal/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  if (res.status === 404) throw new Error("not-found");
  if (!res.ok) throw new Error(`Failed to load document (${res.status})`);
  return (await res.json()) as LegalDoc;
}
