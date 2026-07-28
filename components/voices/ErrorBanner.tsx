"use client";

import { IonIcon } from "../IonIcon";

/**
 * ErrorBanner — the red-bordered "Could not reach the API" block shown
 * on the /voices page when the fetch fails. The page passes the raw
 * error string; this component owns the surrounding JSX.
 */
export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-[var(--color-rust)]/30 bg-[var(--color-rust)]/5 px-5 py-4 text-sm text-[var(--color-rust)]">
      <div className="flex items-start gap-3">
        <IonIcon
          name="alert-circle-outline"
          size={20}
          className="mt-0.5 shrink-0"
        />
        <div>
          <div className="font-medium">Could not reach the API</div>
          <div className="mt-1 text-[var(--color-ink-soft)]">{message}</div>
          <div className="mt-2 text-[11px] text-[var(--color-ink-muted)]">
            Make sure the Sonara backend is running on{" "}
            <code className="rounded bg-white px-1 py-0.5">
              localhost:8002
            </code>{" "}
            (or set{" "}
            <code className="rounded bg-white px-1 py-0.5">
              NEXT_PUBLIC_API_URL
            </code>
            ).
          </div>
        </div>
      </div>
    </div>
  );
}
