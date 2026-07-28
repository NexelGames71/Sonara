"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Members moved into the unified Workspace Settings page (Members tab).
 * Keep this route as a redirect so old links (emails, bookmarks) still land.
 */
export default function MembersRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/account/workspace");
  }, [router]);
  return null;
}
