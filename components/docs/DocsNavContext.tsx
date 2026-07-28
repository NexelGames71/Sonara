"use client";

import { createContext, useContext } from "react";
import type { DocNavGroup } from "@/lib/docs";

/** Shared docs navigation, fetched once in the (docs) layout. */
export const DocsNavContext = createContext<{ groups: DocNavGroup[]; loading: boolean }>({
  groups: [],
  loading: true,
});

export function useDocsNav() {
  return useContext(DocsNavContext);
}
