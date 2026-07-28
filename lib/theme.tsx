"use client";

/**
 * Theme system — light / dark / system, applied app-wide.
 *
 * All components use `var(--color-*)` tokens; the dark values live in
 * globals.css under `:root[data-theme="dark"]`. This module owns the user's
 * choice (persisted in localStorage) and reflects it onto the `data-theme`
 * attribute on <html>. A no-flash inline script (see `themeInitScript`) sets
 * that attribute before paint so there is never a light-flash on load.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Theme = "light" | "dark" | "system";
export type Resolved = "light" | "dark";

export const THEME_KEY = "sonara.theme";

/** Inline script string for the document <head> — runs before React hydrates. */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_KEY}')||'light';var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme:dark)').matches);document.documentElement.setAttribute('data-theme',d?'dark':'light');}catch(e){}})();`;

function systemPrefersDark(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme:dark)").matches;
}

function resolve(theme: Theme): Resolved {
  if (theme === "system") return systemPrefersDark() ? "dark" : "light";
  return theme;
}

function apply(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", resolve(theme));
}

type ThemeContextValue = {
  theme: Theme;
  resolved: Resolved;
  setTheme: (t: Theme) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  resolved: "light",
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");
  const [resolved, setResolved] = useState<Resolved>("light");

  // Hydrate from storage on mount (the init script already set the attribute).
  useEffect(() => {
    let stored: Theme = "light";
    try {
      stored = (localStorage.getItem(THEME_KEY) as Theme) || "light";
    } catch {
      /* ignore */
    }
    setThemeState(stored);
    setResolved(resolve(stored));
  }, []);

  // Follow the OS when in "system" mode.
  useEffect(() => {
    if (theme !== "system" || typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme:dark)");
    const onChange = () => {
      apply("system");
      setResolved(systemPrefersDark() ? "dark" : "light");
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {
      /* ignore */
    }
    apply(t);
    setThemeState(t);
    setResolved(resolve(t));
  }, []);

  const value = useMemo(() => ({ theme, resolved, setTheme }), [theme, resolved, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
