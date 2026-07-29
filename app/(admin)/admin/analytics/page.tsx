"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminAnalytics, type AdminAnalytics } from "@/lib/admin-api";
import { IonIcon } from "@/components/IonIcon";

const RANGE_OPTIONS = [7, 30, 90, 365] as const;
const REFRESH_INTERVAL_MS = 5000;

function number(value: number) {
  return new Intl.NumberFormat("en-US").format(value || 0);
}

function percent(value: number) {
  return `${Math.round((value || 0) * 1000) / 10}%`;
}

function seconds(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "-";
  return `${value.toFixed(2)}s`;
}

function dateLabel(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function StatCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: string;
}) {
  return (
    <div className="rounded-[18px] border border-[var(--color-stone)] bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-smoke)]">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold text-[var(--color-ink)]">
            {value}
          </p>
          <p className="mt-1 text-xs text-[var(--color-smoke)]">{detail}</p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-warm-taupe)]">
          <IonIcon name={icon} size={17} />
        </span>
      </div>
    </div>
  );
}

function Bar({
  value,
  max,
  tone = "ink",
}: {
  value: number;
  max: number;
  tone?: "ink" | "danger";
}) {
  const width = max > 0 ? Math.max(3, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2 rounded-full bg-[var(--color-stone)]">
      <div
        className={`h-2 rounded-full ${
          tone === "danger" ? "bg-[#e34948]" : "bg-[var(--color-ink)]"
        }`}
        style={{ width: `${width}%` }}
      />
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [days, setDays] = useState<(typeof RANGE_OPTIONS)[number]>(30);
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const loadAnalytics = useCallback(
    async (silent = false) => {
      const requestId = ++requestRef.current;
      if (!silent) setLoading(true);
      try {
        const payload = await adminAnalytics(days);
        if (requestId !== requestRef.current) return;
        setData(payload);
        setLastUpdated(new Date());
        setError(null);
      } catch (err) {
        if (requestId === requestRef.current) {
          setError(err instanceof Error ? err.message : "Failed");
        }
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
        }
      }
    },
    [days]
  );

  useEffect(() => {
    loadAnalytics(false);

    const interval = window.setInterval(() => {
      if (document.visibilityState !== "hidden") {
        loadAnalytics(true);
      }
    }, REFRESH_INTERVAL_MS);
    const refreshOnFocus = () => loadAnalytics(true);
    const refreshOnVisible = () => {
      if (document.visibilityState === "visible") loadAnalytics(true);
    };

    window.addEventListener("focus", refreshOnFocus);
    document.addEventListener("visibilitychange", refreshOnVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshOnFocus);
      document.removeEventListener("visibilitychange", refreshOnVisible);
    };
  }, [loadAnalytics]);

  const maxDailyTokens = useMemo(
    () =>
      Math.max(
        0,
        ...(data?.daily_usage.map((item) => item.tokens) ?? [])
      ),
    [data]
  );
  const maxVoiceTokens = useMemo(
    () =>
      Math.max(
        0,
        ...(data?.voice_performance.map((item) => item.tokens) ?? [])
      ),
    [data]
  );
  const maxRequestCalls = useMemo(
    () =>
      Math.max(
        0,
        ...((data?.request_performance ?? []).map((item) => item.calls))
      ),
    [data]
  );

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Analytics & Performance</h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--color-smoke)]">
            Voice usage, token consumption, favorites, page traffic, failures,
            and workspace activity in one operational view.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-[var(--color-stone)] bg-white p-1">
            {RANGE_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setDays(option)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                  days === option
                    ? "bg-[var(--color-ink)] text-[var(--color-paper)]"
                    : "text-[var(--color-smoke)]"
                }`}
              >
                {option}d
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[var(--color-smoke)]">
        <span className="inline-flex items-center gap-1 rounded-full bg-[rgba(27,175,122,0.10)] px-2.5 py-1 font-medium text-[#1baf7a]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#1baf7a]" />
          Live
        </span>
        <span>Updates every {REFRESH_INTERVAL_MS / 1000}s while this tab is open.</span>
        {lastUpdated && <span>Last updated {lastUpdated.toLocaleTimeString()}.</span>}
      </div>

      {error && <p className="mt-4 text-sm text-[var(--color-ember-orange)]">{error}</p>}
      {loading && (
        <p className="mt-4 text-sm text-[var(--color-smoke)]">
          Loading analytics...
        </p>
      )}

      {data && (
        <>
          <section className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <StatCard
              label="Tokens"
              value={number(data.summary.tokens)}
              detail={`${number(data.summary.generations)} total generations`}
              icon="flash-outline"
            />
            <StatCard
              label="Failure rate"
              value={percent(data.summary.failure_rate)}
              detail={`${number(data.summary.failed_generations)} failed generations`}
              icon="warning-outline"
            />
            <StatCard
              label="API calls"
              value={number(data.summary.api_calls)}
              detail={`${number(data.summary.api_tokens)} tokens / ${percent(
                data.summary.api_success_rate
              )} success`}
              icon="code-slash-outline"
            />
            <StatCard
              label="Favorites"
              value={number(data.summary.favorites)}
              detail="Voice saves in selected range"
              icon="heart-outline"
            />
            <StatCard
              label="Page views"
              value={number(data.summary.page_views)}
              detail={`${number(data.summary.unique_users)} known users`}
              icon="analytics-outline"
            />
          </section>

          <section className="mt-6 rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Daily token usage</h2>
              <span className="text-xs text-[var(--color-smoke)]">
                Since {dateLabel(data.range.since)}
              </span>
            </div>
            <div className="mt-4 grid gap-2">
              {data.daily_usage.map((item) => (
                <div
                  key={item.date}
                  className="grid items-center gap-3 text-xs md:grid-cols-[92px_1fr_170px]"
                >
                  <span className="text-[var(--color-smoke)]">{item.date}</span>
                  <Bar value={item.tokens} max={maxDailyTokens} />
                  <span className="text-right text-[var(--color-smoke)]">
                    {number(item.tokens)} tokens / {number(item.generations)} runs
                  </span>
                </div>
              ))}
              {data.daily_usage.length === 0 && (
                <p className="text-sm text-[var(--color-smoke)]">
                  No generation activity in this range.
                </p>
              )}
            </div>
          </section>

          <section className="mt-6 rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Request performance</h2>
              <span className="text-xs text-[var(--color-smoke)]">
                {number(data.summary.api_key_calls)} API-key calls across{" "}
                {number(data.summary.api_keys)} keys
              </span>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-[860px] w-full text-left text-xs">
                <thead className="border-b border-[var(--color-stone)] text-[var(--color-smoke)]">
                  <tr>
                    <th className="px-3 py-2 font-medium">Source</th>
                    <th className="px-3 py-2 font-medium">Endpoint</th>
                    <th className="px-3 py-2 font-medium">Auth</th>
                    <th className="px-3 py-2 font-medium">Calls</th>
                    <th className="px-3 py-2 font-medium">Tokens</th>
                    <th className="px-3 py-2 font-medium">Failed</th>
                    <th className="px-3 py-2 font-medium">Avg gen</th>
                    <th className="px-3 py-2 font-medium">Last used</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-stone)]">
                  {(data.request_performance ?? []).slice(0, 12).map((item) => (
                    <tr key={`${item.source}-${item.endpoint}-${item.auth_method}`}>
                      <td className="px-3 py-3">
                        <Badge
                          label={item.source === "api" ? "API" : "Studio"}
                          danger={item.source === "api" && item.failed > 0}
                        />
                      </td>
                      <td className="px-3 py-3 font-medium">{item.endpoint}</td>
                      <td className="px-3 py-3 text-[var(--color-smoke)]">
                        {item.auth_method}
                      </td>
                      <td className="px-3 py-3">
                        <div className="min-w-[110px]">
                          <Bar value={item.calls} max={maxRequestCalls} />
                          <span className="mt-1 block text-[var(--color-smoke)]">
                            {number(item.calls)}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3">{number(item.tokens)}</td>
                      <td className="px-3 py-3">{number(item.failed)}</td>
                      <td className="px-3 py-3">
                        {seconds(item.avg_generation_seconds)}
                      </td>
                      <td className="px-3 py-3 text-[var(--color-smoke)]">
                        {dateLabel(item.last_used_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(data.request_performance ?? []).length === 0 && (
                <p className="py-3 text-sm text-[var(--color-smoke)]">
                  API and Studio request activity will appear after speech generation.
                </p>
              )}
            </div>
          </section>

          <section className="mt-6 rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
            <h2 className="text-sm font-semibold">Voice performance</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-[1180px] w-full text-left text-xs">
                <thead className="border-b border-[var(--color-stone)] text-[var(--color-smoke)]">
                  <tr>
                    <th className="w-[230px] px-3 py-2 font-medium">Voice</th>
                    <th className="w-[120px] px-3 py-2 font-medium">Fit</th>
                    <th className="w-[170px] px-3 py-2 font-medium">Tokens</th>
                    <th className="w-[105px] px-3 py-2 font-medium">Runs</th>
                    <th className="w-[110px] px-3 py-2 font-medium">Favorites</th>
                    <th className="w-[95px] px-3 py-2 font-medium">Avg gen</th>
                    <th className="w-[85px] px-3 py-2 font-medium">Audio</th>
                    <th className="w-[230px] px-3 py-2 font-medium">Status</th>
                    <th className="w-[130px] px-3 py-2 font-medium">Last used</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-stone)]">
                  {data.voice_performance.slice(0, 40).map((voice) => (
                    <tr key={voice.voice_id}>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-[var(--color-ink)]">
                          {voice.name}
                        </div>
                        <div className="text-[var(--color-smoke)]">
                          {voice.voice_id}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[var(--color-smoke)]">
                        {voice.voice_type || "-"}
                      </td>
                      <td className="px-3 py-3">
                        <div className="min-w-[130px]">
                          <Bar value={voice.tokens} max={maxVoiceTokens} />
                          <span className="mt-1 block text-[var(--color-smoke)]">
                            {number(voice.tokens)}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3">{number(voice.generations)}</td>
                      <td className="px-3 py-3">
                        {number(voice.favorites)}
                        <span className="ml-1 text-[var(--color-smoke)]">
                          ({percent(voice.favorite_rate)})
                        </span>
                      </td>
                      <td className="px-3 py-3">{seconds(voice.avg_generation_seconds)}</td>
                      <td className="px-3 py-3">{seconds(voice.avg_audio_seconds)}</td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {voice.published && <Badge label="Live" />}
                          {voice.trending && <Badge label="Trending" />}
                          {voice.verified && <Badge label="Verified" />}
                          {voice.failed > 0 && (
                            <Badge label={`${voice.failed} failed`} danger />
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-[var(--color-smoke)]">
                        {dateLabel(voice.last_used_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <section className="rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
              <h2 className="text-sm font-semibold">Web page performance</h2>
              <div className="mt-4 divide-y divide-[var(--color-stone)]">
                {data.page_performance.slice(0, 12).map((page) => (
                  <div
                    key={page.path}
                    className="grid gap-2 py-3 text-xs md:grid-cols-[1fr_110px_110px_100px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{page.path}</div>
                      <div className="text-[var(--color-smoke)]">
                        {number(page.unique_sessions)} sessions /{" "}
                        {number(page.unique_users)} users
                      </div>
                    </div>
                    <Metric label="Views" value={number(page.views)} />
                    <Metric
                      label="Preview"
                      value={number(page.voice_previews)}
                    />
                    <Metric
                      label="Avg load"
                      value={page.avg_load_ms ? `${page.avg_load_ms}ms` : "-"}
                    />
                  </div>
                ))}
                {data.page_performance.length === 0 && (
                  <p className="py-3 text-sm text-[var(--color-smoke)]">
                    Page analytics will appear after users browse the app.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
              <h2 className="text-sm font-semibold">Workspace usage</h2>
              <div className="mt-4 divide-y divide-[var(--color-stone)]">
                {data.workspace_usage.slice(0, 12).map((workspace) => (
                  <div
                    key={workspace.workspace_id}
                    className="grid gap-2 py-3 text-xs md:grid-cols-[1fr_120px_110px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        {workspace.workspace_name}
                      </div>
                      <div className="truncate text-[var(--color-smoke)]">
                        {workspace.workspace_id}
                      </div>
                    </div>
                    <Metric label="Tokens" value={number(workspace.tokens)} />
                    <Metric label="Users" value={number(workspace.users)} />
                  </div>
                ))}
                {data.workspace_usage.length === 0 && (
                  <p className="py-3 text-sm text-[var(--color-smoke)]">
                    Workspace usage will appear after authenticated generations.
                  </p>
                )}
              </div>
            </section>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <RecentPanel
              title="Recent failures"
              empty="No generation failures in this range."
              rows={data.recent_failures.map((row) => ({
                key: row.id,
                title: `${row.voice_id} / ${row.status}`,
                detail: row.error || `${number(row.tokens)} tokens`,
                time: row.created_at,
              }))}
            />
            <RecentPanel
              title="Recent events"
              empty="No page events in this range."
              rows={data.recent_events.map((row, index) => ({
                key: `${row.created_at}-${index}`,
                title: `${row.event_type} ${row.voice_id ? `/${row.voice_id}` : ""}`,
                detail: row.path,
                time: row.created_at,
              }))}
            />
          </div>
        </>
      )}
    </div>
  );
}

function Badge({ label, danger = false }: { label: string; danger?: boolean }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
        danger
          ? "bg-[rgba(255,71,4,0.08)] text-[var(--color-ember-orange)]"
          : "bg-[var(--color-warm-taupe)] text-[var(--color-smoke)]"
      }`}
    >
      {label}
    </span>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-[var(--color-smoke)]">
        {label}
      </div>
      <div className="mt-0.5 font-semibold text-[var(--color-ink)]">{value}</div>
    </div>
  );
}

function RecentPanel({
  title,
  empty,
  rows,
}: {
  title: string;
  empty: string;
  rows: Array<{ key: string; title: string; detail: string; time: string }>;
}) {
  return (
    <section className="rounded-[20px] border border-[var(--color-stone)] bg-white p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="mt-4 divide-y divide-[var(--color-stone)]">
        {rows.map((row) => (
          <div key={row.key} className="py-3 text-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate font-medium">{row.title}</div>
                <div className="mt-1 line-clamp-2 text-[var(--color-smoke)]">
                  {row.detail}
                </div>
              </div>
              <span className="shrink-0 text-[var(--color-smoke)]">
                {dateLabel(row.time)}
              </span>
            </div>
          </div>
        ))}
        {rows.length === 0 && (
          <p className="py-3 text-sm text-[var(--color-smoke)]">{empty}</p>
        )}
      </div>
    </section>
  );
}
