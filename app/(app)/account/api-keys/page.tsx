"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * API keys moved into the Developers hub (API Keys tab). Redirect old links.
 */
export default function ApiKeysRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/account/developers");
  }, [router]);
  return null;
}
