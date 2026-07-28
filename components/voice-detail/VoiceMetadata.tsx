/**
 * VoiceMetadata — the dl/dt/dd table at the bottom of the voice detail
 * page. Pass the values directly; the component handles labels and
 * mono vs proportional text.
 */
export function VoiceMetadata({
  rows,
}: {
  rows: { label: string; value: string; mono?: boolean }[];
}) {
  return (
    <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-paper)] p-5 text-sm sm:grid-cols-3">
      {rows.map((r) => (
        <div key={r.label} className="min-w-0">
          <dt className="text-[10px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)]">
            {r.label}
          </dt>
          <dd
            className={`mt-0.5 truncate text-[var(--color-ink)] ${
              r.mono ? "font-mono text-[12px]" : "text-sm"
            }`}
          >
            {r.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
