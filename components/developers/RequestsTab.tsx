"use client";

import { useEffect, useMemo, useState } from "react";
import { fetchRequests, statusCode, type DevRequest } from "@/lib/developers";
import { ChartCard, TimelineBars } from "./charts";

type Filter = "all" | "200" | "400" | "500";

const CODE_STYLE: Record<number, { bg: string; fg: string }> = {
  200: { bg: "rgba(27,175,122,0.12)", fg: "#0f7a52" },
  400: { bg: "rgba(237,161,0,0.14)", fg: "#8a5e00" },
  500: { bg: "rgba(227,73,72,0.12)", fg: "#b02e2d" },
};

/** Developers → Request Log: filterable timeline + detailed request table. */
export function RequestsTab() {
  const [rows, setRows] = useState<DevRequest[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRequests(200)
      .then(setRows)
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== "all" && String(statusCode(r.status)) !== filter) return false;
      if (needle) {
        const hay = `${r.endpoint} ${r.voice_id} ${r.model_id}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [rows, filter, q]);

  const timeline = useMemo(() => hourlyTimeline(filtered), [filtered]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length, "200": 0, "400": 0, "500": 0 };
    for (const r of rows) c[String(statusCode(r.status))]++;
    return c;
  }, [rows]);

  return (
    <div className="space-y-4">
      <ChartCard
        title="Request volume"
        right={
          <span className="text-[12px] text-[var(--color-smoke)]">
            {filtered.length.toLocaleString()} shown
          </span>
        }
      >
        <TimelineBars data={timeline} unit="Requests" />
      </ChartCard>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-full border border-[var(--color-stone)] p-0.5">
          {(["all", "200", "400", "500"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                filter === f
                  ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                  : "text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
              }`}
            >
              {f === "all" ? "All" : f}
              <span className="ml-1 opacity-60">{counts[f] ?? 0}</span>
            </button>
          ))}
        </div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search path, model, or voice…"
          className="h-9 min-w-[220px] flex-1 rounded-full border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-4 text-[13px] outline-none focus:border-[var(--color-ink)]"
        />
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)]">
        <div className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-3 border-b border-[var(--color-stone)] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-smoke)]">
          <span>Code</span>
          <span>Request</span>
          <span className="text-right">Chars</span>
          <span className="text-right">Latency</span>
          <span className="text-right">Timestamp</span>
        </div>
        {loading ? (
          <div className="p-4 text-sm text-[var(--color-smoke)]">Loading…</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--color-smoke)]">
            No requests match this filter.
          </div>
        ) : (
          filtered.map((r) => {
            const code = statusCode(r.status);
            const style = CODE_STYLE[code];
            return (
              <div
                key={r.id}
                className="grid grid-cols-[auto_1fr_auto_auto_auto] items-center gap-3 border-b border-[var(--color-stone)] px-4 py-2.5 text-[13px] last:border-b-0 hover:bg-[var(--color-warm-taupe)]/40"
              >
                <span
                  className="rounded-md px-2 py-0.5 text-center font-mono text-[12px] font-semibold tabular-nums"
                  style={{ background: style.bg, color: style.fg }}
                >
                  {code}
                </span>
                <span className="min-w-0 truncate">
                  <span className="font-mono text-[12px] text-[var(--color-ink)]">
                    {r.endpoint}
                  </span>
                  <span className="ml-2 text-[12px] text-[var(--color-smoke)]">
                    {r.model_id} · {r.voice_id}
                  </span>
                </span>
                <span className="text-right tabular-nums text-[var(--color-graphite)]">
                  {r.char_count.toLocaleString()}
                </span>
                <span className="text-right tabular-nums text-[var(--color-graphite)]">
                  {r.duration_seconds != null ? `${r.duration_seconds.toFixed(2)}s` : "—"}
                </span>
                <span className="text-right text-[12px] text-[var(--color-smoke)]">
                  {r.created_at ? new Date(r.created_at).toLocaleString() : "—"}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/** Bucket the (already filtered) rows into 24 hourly bars ending now. */
function hourlyTimeline(rows: DevRequest[]): { label: string; value: number }[] {
  const HOURS = 24;
  const now = new Date();
  const buckets = Array.from({ length: HOURS }, (_, i) => {
    const d = new Date(now);
    d.setMinutes(0, 0, 0);
    d.setHours(now.getHours() - (HOURS - 1 - i));
    return { d, value: 0 };
  });
  const start = buckets[0].d.getTime();
  for (const r of rows) {
    if (!r.created_at) continue;
    const t = new Date(r.created_at).getTime();
    const idx = Math.floor((t - start) / (3600 * 1000));
    if (idx >= 0 && idx < HOURS) buckets[idx].value++;
  }
  return buckets.map((b) => ({
    label: b.d.toLocaleTimeString(undefined, { hour: "numeric" }),
    value: b.value,
  }));
}
