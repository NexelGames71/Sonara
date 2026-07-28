/**
 * LibrarySkeleton — six pulsing placeholder cards shown while the
 * /voices page is loading.
 */
export function LibrarySkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-5"
        >
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
              <div className="h-2.5 w-32 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-2.5 w-full animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
            <div className="h-2.5 w-3/4 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
          </div>
          <div className="mt-4 flex gap-1.5">
            <div className="h-5 w-12 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
            <div className="h-5 w-16 animate-pulse rounded-full bg-[var(--color-cream-deep)]" />
          </div>
        </div>
      ))}
    </div>
  );
}
