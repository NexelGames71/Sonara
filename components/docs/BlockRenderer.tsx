"use client";

/**
 * BlockRenderer — turns the CMS's stored block JSON into rendered docs content.
 * Every block `type` maps to a kit primitive; unknown types are ignored so new
 * block kinds are a purely additive frontend change. Chart blocks may pull the
 * viewer's live workspace analytics via a `source`.
 */

import { useEffect, useState } from "react";
import type { DocBlock } from "@/lib/docs";
import {
  fetchAnalytics,
  fetchRequests,
  codeBuckets,
  type CodeBucket,
} from "@/lib/developers";
import { AreaLine, ChartCard, StatusBreakdown, TopPaths, TimelineBars } from "@/components/developers/charts";
import {
  H2,
  H3,
  P,
  UL,
  Callout,
  CardGrid,
  DocCard,
  Steps,
  Step,
  ParamTable,
  ParamField,
  Table,
  CodeGroup,
  CodeBlock,
} from "./kit";

type Series = { label: string; value: number }[];

export function BlockRenderer({ blocks }: { blocks: DocBlock[] }) {
  // Live data is fetched once and shared by any chart block that needs it.
  const [live, setLive] = useState<{
    requests: Series;
    latency: Series;
    status: CodeBucket[];
    ready: boolean;
    authed: boolean;
  }>({ requests: [], latency: [], status: [], ready: false, authed: false });

  const needsLive = blocks.some(
    (b) => b.type === "chart" && typeof (b as { source?: string }).source === "string"
  );

  useEffect(() => {
    if (!needsLive) return;
    (async () => {
      try {
        const [analytics, rows] = await Promise.all([fetchAnalytics(14), fetchRequests(200)]);
        const requests = analytics.series.map((s) => ({ label: fmtDay(s.date), value: s.calls }));
        const byDay = new Map<string, { sum: number; n: number }>();
        for (const r of rows) {
          if (r.duration_seconds == null || !r.created_at) continue;
          const d = r.created_at.slice(0, 10);
          const e = byDay.get(d) ?? { sum: 0, n: 0 };
          e.sum += r.duration_seconds;
          e.n += 1;
          byDay.set(d, e);
        }
        const latency = [...byDay.keys()].sort().map((d) => ({
          label: fmtDay(d),
          value: byDay.get(d)!.sum / byDay.get(d)!.n,
        }));
        setLive({
          requests,
          latency: latency.length ? latency : [{ label: "", value: 0 }],
          status: codeBuckets(rows),
          ready: true,
          authed: true,
        });
      } catch {
        // Not signed in / no workspace — charts fall back to an empty state.
        setLive((s) => ({ ...s, ready: true, authed: false }));
      }
    })();
  }, [needsLive]);

  return (
    <>
      {blocks.map((b, i) => (
        <Block key={i} block={b} live={live} />
      ))}
    </>
  );
}

function Block({
  block,
  live,
}: {
  block: DocBlock;
  live: { requests: Series; latency: Series; status: CodeBucket[]; ready: boolean; authed: boolean };
}) {
  const b = block as Record<string, unknown>;
  switch (block.type) {
    case "heading":
      return b.level === 3 ? <H3>{s(b.text)}</H3> : <H2>{s(b.text)}</H2>;
    case "paragraph":
      return <P>{s(b.text)}</P>;
    case "list":
      return (
        <UL>
          {arr(b.items).map((it, i) => (
            <li key={i}>{s(it)}</li>
          ))}
        </UL>
      );
    case "callout":
      return (
        <Callout type={(s(b.variant) as "info" | "tip" | "warning" | "note") || "info"} title={b.title ? s(b.title) : undefined}>
          {s(b.text)}
        </Callout>
      );
    case "code":
      if (Array.isArray(b.tabs) && b.tabs.length) {
        return (
          <CodeGroup
            tabs={(b.tabs as { label: string; lang: string; code: string }[]).map((t) => ({
              label: t.label,
              lang: t.lang || "text",
              code: t.code || "",
            }))}
          />
        );
      }
      return <CodeBlock code={s(b.code)} lang={s(b.lang) || "text"} />;
    case "table":
      return (
        <Table
          head={arr(b.head).map(s)}
          rows={(arr(b.rows) as unknown[][]).map((r) => (Array.isArray(r) ? r.map((c) => s(c)) : []))}
        />
      );
    case "params":
      return (
        <ParamTable>
          {arr(b.items).map((raw, i) => {
            const it = raw as Record<string, unknown>;
            return (
              <ParamField key={i} name={s(it.name)} type={s(it.type)} required={Boolean(it.required)}>
                {s(it.desc)}
              </ParamField>
            );
          })}
        </ParamTable>
      );
    case "cards":
      return (
        <CardGrid cols={arr(b.items).length >= 3 && arr(b.items).length % 3 === 0 ? 3 : 2}>
          {arr(b.items).map((raw, i) => {
            const it = raw as Record<string, unknown>;
            return (
              <DocCard key={i} icon={s(it.icon) || "document-text-outline"} title={s(it.title)} href={s(it.href) || "#"}>
                {s(it.text)}
              </DocCard>
            );
          })}
        </CardGrid>
      );
    case "steps":
      return (
        <Steps>
          {arr(b.items).map((raw, i) => {
            const it = raw as Record<string, unknown>;
            return (
              <Step key={i} title={s(it.title)}>
                {s(it.text)}
              </Step>
            );
          })}
        </Steps>
      );
    case "divider":
      return <hr className="my-2 border-[var(--color-stone)]" />;
    case "image":
      // eslint-disable-next-line @next/next/no-img-element
      return (
        <img
          src={s(b.url)}
          alt={s(b.alt)}
          className="w-full rounded-[var(--radius-card)] border border-[var(--color-stone)]"
        />
      );
    case "chart":
      return <ChartBlock block={b} live={live} />;
    default:
      return null;
  }
}

function ChartBlock({
  block,
  live,
}: {
  block: Record<string, unknown>;
  live: { requests: Series; latency: Series; status: CodeBucket[]; ready: boolean; authed: boolean };
}) {
  const chart = s(block.chart) || "area";
  const title = s(block.title) || "Chart";
  const unit = s(block.unit) || "Value";
  const source = block.source ? s(block.source) : "";

  // Resolve the data: live source, or author-provided static data.
  let data: Series = arr(block.data).map((raw) => {
    const it = raw as Record<string, unknown>;
    return { label: s(it.label), value: Number(it.value) || 0 };
  });
  let status = live.status;
  const isLive = Boolean(source);
  if (source === "live-requests") data = live.requests;
  else if (source === "live-latency") data = live.latency;

  if (isLive && !live.ready) {
    return (
      <ChartCard title={title}>
        <div className="py-8 text-center text-[13px] text-[var(--color-smoke)]">Loading…</div>
      </ChartCard>
    );
  }
  if (isLive && !live.authed) {
    return (
      <ChartCard title={title}>
        <div className="py-8 text-center text-[13px] text-[var(--color-smoke)]">
          Sign in to see your live data.
        </div>
      </ChartCard>
    );
  }

  const empty = chart === "status" ? status.length === 0 : data.length === 0 || data.every((d) => !d.value);

  return (
    <ChartCard title={title}>
      {empty ? (
        <div className="py-8 text-center text-[13px] text-[var(--color-smoke)]">No data yet.</div>
      ) : chart === "bars" ? (
        <TimelineBars data={data} unit={unit} />
      ) : chart === "status" ? (
        <StatusBreakdown items={status} />
      ) : chart === "top" ? (
        <TopPaths rows={data} />
      ) : (
        <AreaLine data={data} unit={unit} />
      )}
    </ChartCard>
  );
}

// --- coercion helpers (blocks are freeform JSON) ---------------------------
function s(v: unknown): string {
  return v == null ? "" : String(v);
}
function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}
function fmtDay(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
