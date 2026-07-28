"use client";

import { useEffect, useRef } from "react";

export const ADMIN_REFRESH_EVENT = "sonara:admin-refresh";
export const ADMIN_REFRESH_INTERVAL_MS = 10000;

function editingElementActive() {
  if (typeof document === "undefined") return false;
  const active = document.activeElement;
  if (!active) return false;
  const tag = active.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    active.getAttribute("contenteditable") === "true"
  );
}

export function useAdminAutoRefresh(refresh: () => void | Promise<void>) {
  const refreshRef = useRef(refresh);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    function onRefresh() {
      if (document.visibilityState !== "visible") return;
      if (editingElementActive()) return;
      void refreshRef.current();
    }

    window.addEventListener(ADMIN_REFRESH_EVENT, onRefresh);
    window.addEventListener("focus", onRefresh);
    return () => {
      window.removeEventListener(ADMIN_REFRESH_EVENT, onRefresh);
      window.removeEventListener("focus", onRefresh);
    };
  }, []);
}
