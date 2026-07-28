export const DEFAULT_PROMO_TITLE = "Studio-grade voices, ready to speak";
export const DEFAULT_PROMO_SUBTITLE = "Sonara 0.5";
export const DEFAULT_PROMO_BULLETS = [
  "Six signature voices, tuned for long-form reads",
  "Natural pacing and expressive delivery",
  "Instant WAV export",
];
export const DEFAULT_PROMO_CTA_LABEL = "Explore voices";
export const DEFAULT_PROMO_CTA_HREF = "/voices";
export const DEFAULT_PROMO_CTAS = [
  { label: DEFAULT_PROMO_CTA_LABEL, href: DEFAULT_PROMO_CTA_HREF },
];
export const DEFAULT_PROMO_ORB_PALETTE = ["#6d5dfc", "#ff6b35", "#ff7ac4"];
export const DEFAULT_PROMO_ORB_DESIGN = "sonara";

export const PROMO_CTA_ROUTES = [
  { href: "/", label: "Website home" },
  { href: "/studio", label: "Studio home" },
  { href: "/voices", label: "Voice library" },
  { href: "/templates", label: "Templates" },
  { href: "/assets", label: "Assets" },
  { href: "/text-to-speech", label: "Text to Speech" },
  { href: "/voice-changer", label: "Voice Changer" },
  { href: "/voice-isolator", label: "Voice Isolator" },
  { href: "/pricing", label: "Pricing" },
  { href: "/api-pricing", label: "API pricing" },
  { href: "/docs", label: "Docs" },
  { href: "/account/api-keys", label: "API keys" },
  { href: "/account/billing", label: "Billing" },
  { href: "/account/developers", label: "Developers" },
  { href: "/account/members", label: "Team members" },
  { href: "/account/workspace", label: "Workspace settings" },
  { href: "/invite", label: "Invite" },
] as const;

export const PROMO_ORB_DESIGNS = [
  { id: "sonara", label: "Sonara glow" },
  { id: "aura", label: "Soft aura" },
  { id: "ribbon", label: "Ribbon bloom" },
  { id: "prism", label: "Prism core" },
] as const;

const GENERATED_PALETTES = [
  ["#2563eb", "#ff5a1f", "#f472b6"],
  ["#0f766e", "#38bdf8", "#a855f7"],
  ["#7c2d12", "#f59e0b", "#0284c7"],
  ["#312e81", "#22c55e", "#fb7185"],
  ["#581c87", "#06b6d4", "#f97316"],
  ["#0f172a", "#3b82f6", "#f43f5e"],
  ["#064e3b", "#84cc16", "#38bdf8"],
  ["#4c0519", "#e11d48", "#fbbf24"],
];

function isHexColor(value: string) {
  return /^#[0-9a-f]{6}$/i.test(value.trim());
}

export function normalizePromoOrbPalette(
  palette?: string[] | null
): string[] {
  const values = Array.isArray(palette)
    ? palette.map((value) => String(value).trim()).filter(isHexColor)
    : [];
  const merged = [...values, ...DEFAULT_PROMO_ORB_PALETTE];
  return merged.slice(0, 3);
}

export function normalizePromoOrbDesign(design?: string | null): string {
  const value = String(design || "").trim();
  return PROMO_ORB_DESIGNS.some((item) => item.id === value)
    ? value
    : DEFAULT_PROMO_ORB_DESIGN;
}

export function promoOrbBackground(
  palette?: string[] | null,
  design?: string | null
) {
  const [a, b, c] = normalizePromoOrbPalette(palette);
  switch (normalizePromoOrbDesign(design)) {
    case "aura":
      return `radial-gradient(circle at 42% 38%, ${a}, transparent 46%), radial-gradient(circle at 62% 64%, ${b}, transparent 52%), radial-gradient(circle at 50% 50%, ${c}, transparent 68%)`;
    case "ribbon":
      return `radial-gradient(ellipse at 28% 64%, ${b}, transparent 54%), radial-gradient(ellipse at 70% 34%, ${a}, transparent 58%), linear-gradient(135deg, ${c}, transparent 46%, ${b})`;
    case "prism":
      return `conic-gradient(from 140deg at 52% 48%, ${a}, ${c}, ${b}, ${a}), radial-gradient(circle at 50% 50%, rgba(255,255,255,0.24), transparent 52%)`;
    default:
      return `radial-gradient(circle at 35% 30%, ${a}, transparent 60%), radial-gradient(circle at 70% 70%, ${b}, transparent 62%), radial-gradient(circle at 50% 50%, ${c}, transparent 70%)`;
  }
}

export function generatePromoOrb() {
  const palette =
    GENERATED_PALETTES[Math.floor(Math.random() * GENERATED_PALETTES.length)] ??
    DEFAULT_PROMO_ORB_PALETTE;
  const design =
    PROMO_ORB_DESIGNS[Math.floor(Math.random() * PROMO_ORB_DESIGNS.length)] ??
    PROMO_ORB_DESIGNS[0];
  return {
    orb_palette: [...palette],
    orb_design: design.id,
  };
}
