"use client";

import { useEffect } from "react";
import { client } from "@/lib/appwrite";

/**
 * AppwritePing — fires `client.ping()` once on mount to verify the
 * Appwrite backend is reachable from the browser. Mounted in the
 * root layout so every page-load pings the cloud project.
 *
 * The ping is fire-and-forget: any error is logged to the console
 * but does not affect page rendering, since Appwrite is not yet
 * wired into the product data flow.
 */
export function AppwritePing() {
  useEffect(() => {
    client
      .ping()
      .then(() => {
        // eslint-disable-next-line no-console
        console.log("[Appwrite] ping OK");
      })
      .catch((e) => {
        // eslint-disable-next-line no-console
        console.warn("[Appwrite] ping failed:", e);
      });
  }, []);

  return null;
}
