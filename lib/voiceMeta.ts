// Shared metadata for the voice surfaces (library, detail, studio language picker).
// Kept in one place so the studio and the /voices pages don't drift.

export type LanguageMeta = { label: string; flag: string; country: string };

export const LANGUAGE_LABELS: Record<string, LanguageMeta> = {
  en: { label: "English", flag: "us", country: "us" },
  es: { label: "Spanish", flag: "es", country: "es" },
  fr: { label: "French", flag: "fr", country: "fr" },
  de: { label: "German", flag: "de", country: "de" },
  it: { label: "Italian", flag: "it", country: "it" },
  pt: { label: "Portuguese", flag: "pt", country: "pt" },
  ja: { label: "Japanese", flag: "jp", country: "jp" },
  ko: { label: "Korean", flag: "kr", country: "kr" },
  zh: { label: "Mandarin", flag: "cn", country: "cn" },
};

export const FALLBACK_LANG: LanguageMeta = {
  label: "Unknown",
  flag: "",
  country: "",
};

const ACCENT_COUNTRIES: Record<string, string> = {
  american: "US",
  us: "US",
  usa: "US",
  "u.s.": "US",
  "united states": "US",
  british: "GB",
  uk: "GB",
  "u.k.": "GB",
  england: "GB",
  english: "GB",
  australian: "AU",
  australia: "AU",
  au: "AU",
  canadian: "CA",
  canada: "CA",
  ca: "CA",
  indian: "IN",
  india: "IN",
  irish: "IE",
  ireland: "IE",
  spanish: "ES",
  french: "FR",
  german: "DE",
  italian: "IT",
  portuguese: "PT",
  japanese: "JP",
  korean: "KR",
  mandarin: "CN",
  chinese: "CN",
};

export function languageMeta(code: string | null | undefined): LanguageMeta {
  if (!code) return FALLBACK_LANG;
  return LANGUAGE_LABELS[code] ?? FALLBACK_LANG;
}

export function flagForVoice(
  language: string | null | undefined,
  accent: string | null | undefined
): string {
  const key = (accent || "").trim().toLowerCase();
  const country = ACCENT_COUNTRIES[key];
  return (country || languageMeta(language).country).toLowerCase();
}

// Predefined sort modes for the library.
export type SortMode = "az" | "za";
export const SORT_OPTIONS: { id: SortMode; label: string }[] = [
  { id: "az", label: "A-Z" },
  { id: "za", label: "Z-A" },
];
