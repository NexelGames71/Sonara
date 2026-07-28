"use client";

import { useEffect, useMemo, useState } from "react";
import {
  fetchAnalytics,
  fetchRequests,
  avgLatency,
  codeBuckets,
  topModels,
  type Analytics,
  type DevRequest,
} from "@/lib/developers";
import {
  AreaLine,
  ChartCard,
  StatTile,
  StatusBreakdown,
  TopPaths,
  STATUS,
} from "./charts";

const RANGES = [7, 14, 30] as const;
type Range = (typeof RANGES)[number];

/** Developers → Analytics: request volume, status mix, latency, top models. */
export function AnalyticsTab() {
  const [range, setRange] = useState<Range>(14);
  const [data, setData] = useState<Analytics | null>(null);
  const [rows, setRows] = useState<DevRequest[]>([]);

  useEffect(() => {
    fetchAnalytics(range).then(setData).catch(() => setData(null));
  }, [range]);
  useEffect(() => {
    fetchRequests(200).then(setRows).catch(() => setRows([]));
  }, []);

  const series = useMemo(
    () => (data?.series ?? []).map((s) => ({ label: fmtDay(s.date), value: s.calls })),
    [data]
  );
  const charSpark = useMemo(() => (data?.series ?? []).map((s) => s.chars), [data]);
  const buckets = useMemo(() => codeBuckets(rows), [rows]);
  const latency = avgLatency(rows);
  const models = useMemo(() => topModels(rows, 5), [rows]);

  if (!data)
    return (
      <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4 text-sm text-[var(--color-smoke)]">
        Loading analytics…
      </div>
    );

  const okRate = Math.round(data.success_rate * 100);

  return (
    <div className="space-y-4">
      {/* Range selector */}
      <div className="flex items-center justify-between">
        <span className="text-[13px] text-[var(--color-smoke)]">
          Last {range} days · your workspace
        </span>
        <div className="flex gap-1 rounded-full border border-[var(--color-stone)] p-0.5">
          {RANGES.map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                range === r
                  ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                  : "text-[var(--color-smoke)] hover:text-[var(--color-ink)]"
              }`}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label={`API calls (${range}d)`}
          value={data.total_calls.toLocaleString()}
          spark={series.map((s) => s.value)}
        />
        <StatTile
          label="Characters"
          value={data.total_chars.toLocaleString()}
          spark={charSpark}
        />
        <StatTile
          label="Success rate"
          value={`${okRate}%`}
          sub={okRate >= 99 ? "Healthy" : okRate >= 95 ? "Watch" : "Degraded"}
          accent={okRate >= 99 ? STATUS.ok : okRate >= 95 ? STATUS.warn : STATUS.err}
        />
        <StatTile
          label="Avg latency"
          value={latency ? `${latency.toFixed(2)}s` : "—"}
          sub={rows.length ? `across ${rows.length} calls` : undefined}
        />
      </div>

      {/* Main volume chart */}
      <ChartCard
        title="Total requests"
        right={
          <span className="text-2xl font-semibold tabular-nums text-[var(--color-ink)]">
            {data.total_calls.toLocaleString()}
          </span>
        }
      >
        <AreaLine data={series} unit="Requests" />
      </ChartCard>

      {/* Status + latency row */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Response codes">
          {buckets.length ? (
            <StatusBreakdown items={buckets} />
          ) : (
            <div className="text-[13px] text-[var(--color-smoke)]">No requests yet.</div>
          )}
        </ChartCard>
        <ChartCard
          title="Average latency"
          right={
            <span className="text-lg font-semibold tabular-nums text-[var(--color-ink)]">
              {latency ? `${latency.toFixed(2)}s` : "—"}
            </span>
          }
        >
          <AreaLine
            data={latencySeries(rows)}
            height={160}
            unit="Latency"
            format={(n) => `${n.toFixed(2)}s`}
          />
        </ChartCard>
      </div>

      {/* Top models */}
      <ChartCard title="Top called models">
        <TopPaths rows={models} />
      </ChartCard>
    </div>
  );
}

/** Bucket request latencies by day into an ordered series for the small chart. */
function latencySeries(rows: DevRequest[]): { label: string; value: number }[] {
  const byDay = new Map<string, { sum: number; n: number }>();
  for (const r of rows) {
    if (r.duration_seconds == null || !r.created_at) continue;
    const day = r.created_at.slice(0, 10);
    const e = byDay.get(day) ?? { sum: 0, n: 0 };
    e.sum += r.duration_seconds;
    e.n += 1;
    byDay.set(day, e);
  }
  const days = [...byDay.keys()].sort();
  if (days.length === 0) return [{ label: "", value: 0 }];
  return days.map((d) => ({ label: fmtDay(d), value: byDay.get(d)!.sum / byDay.get(d)!.n }));
}

function fmtDay(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
