"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { trackPageEvent } from "@/lib/api";

export function PageAnalyticsTracker() {
  const pathname = usePathname();
  const startedAt = useRef<number>(
    typeof performance !== "undefined" ? performance.now() : 0
  );

  useEffect(() => {
    const query = typeof window !== "undefined" ? window.location.search : "";
    const path = `${pathname}${query}`;
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const loadMs = startedAt.current ? Math.round(now - startedAt.current) : 0;
    startedAt.current = now;
    trackPageEvent({
      path,
      event_type: "page_view",
      load_ms: loadMs,
    });
  }, [pathname]);

  return null;
}
