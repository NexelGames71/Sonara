// Voice categories for the /voices library.
//
// Categories are derived from the live catalog, not hard-coded, so a new
// voice with a "Narration" tag automatically shows up in "Narrators". Each
// category declares a `match` predicate over a Voice. A category is hidden
// from the strip if its match returns an empty list — so the strip is never
// noisy with empty sections.

import type { Voice } from "./api";

export type CategoryId =
  | "all"
  | "trending"
  | "narrators"
  | "conversational"
  | "assistants"
  | "explainer"
  | "reflective";

export type Category = {
  id: CategoryId;
  label: string;
  icon: string; // ionicon name (no variant suffix)
  // Returns true if `v` belongs to this category. The second `all` arg is
  // the full voice list — useful for "trending" style categories that pick
  // from the head of the catalog.
  match: (v: Voice, all: Voice[]) => boolean;
  // When true, this category is treated as "featured": the page renders a
  // wider hero card row instead of the standard grid.
  featured?: boolean;
};

// Order matters: this is the order pills render in the strip.
export const CATEGORIES: Category[] = [
  {
    id: "all",
    label: "All voices",
    icon: "grid",
    match: () => true,
  },
  {
    id: "trending",
    label: "Trending",
    icon: "flame",
    // Trending = the first 3 catalog voices by id-order (a stable, curated
    // pick that the project maintainers can swap out by reordering the
    // catalog in api/voices.py). We re-derive it from the live list so it
    // never references a voice that doesn't exist.
    match: (v, all) => all.slice(0, 3).some((x) => x.id === v.id),
    featured: true,
  },
  {
    id: "narrators",
    label: "Narrators",
    icon: "book",
    match: (v) => v.tags.includes("Narration"),
  },
  {
    id: "conversational",
    label: "Conversational",
    icon: "chatbubbles",
    match: (v) => v.tags.includes("Conversational"),
  },
  {
    id: "assistants",
    label: "Assistants",
    icon: "headset",
    match: (v) => v.tags.includes("Assistant"),
  },
  {
    id: "explainer",
    label: "Explainer",
    icon: "school",
    match: (v) =>
      v.tags.includes("Explainer") || v.tags.includes("Educational"),
  },
  {
    id: "reflective",
    label: "Reflective",
    icon: "newspaper",
    match: (v) => v.tags.includes("Reflective") || v.tags.includes("Grounded"),
  },
];

/**
 * Returns the categories that have at least one matching voice in `voices`,
 * preserving the order in CATEGORIES. The "all" category is always present
 * (it never goes empty).
 */
export function availableCategories(voices: Voice[]): Category[] {
  return CATEGORIES.filter((c) => {
    if (c.id === "all") return true;
    return voices.some((v) => c.match(v, voices));
  });
}

/**
 * Returns the subset of `voices` that match the given category. The "all"
 * category returns the input unchanged.
 */
export function applyCategory(voices: Voice[], id: CategoryId): Voice[] {
  const cat = CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
  return voices.filter((v) => cat.match(v, voices));
}
