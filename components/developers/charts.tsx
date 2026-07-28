"use client";

/**
 * charts — a tiny, dependency-free SVG chart kit for the Developers surface.
 *
 * Everything here follows the house data-viz rules: thin marks, a recessive
 * grid, 4px-rounded data-ends, a single accent hue for single-series plots,
 * and a hover crosshair/tooltip on every plotted form. Colors resolve to the
 * Sonara tokens so charts stay on-brand in light or dark.
 *
 * Series accent = brand blue (`--color-violet-spark`). Response-code status
 * uses a fixed good/warning/critical scale (green/amber/red) and is ALWAYS
 * paired with a numeric label, never color alone.
 */

import { useRef, useState, type ReactNode } from "react";

export const SERIES = "var(--color-violet-spark)"; // #0447ff — single-series accent
export const STATUS = {
  ok: "#1baf7a", // 2xx
  warn: "#eda100", // 4xx
  err: "#e34948", // 5xx
} as const;

const GRID = "var(--color-stone)";
const AXIS = "var(--color-ash)";

// ---------------------------------------------------------------------------
// StatTile — hero number with optional delta + inline sparkline.
// ---------------------------------------------------------------------------
export function StatTile({
  label,
  value,
  sub,
  spark,
  accent = SERIES,
}: {
  label: string;
  value: string;
  sub?: string;
  spark?: number[];
  accent?: string;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4">
      <div className="text-[12px] text-[var(--color-smoke)]">{label}</div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <div className="text-2xl font-semibold tabular-nums text-[var(--color-ink)]">
          {value}
        </div>
        {spark && spark.length > 1 && (
          <Sparkline data={spark} color={accent} className="h-8 w-24" />
        )}
      </div>
      {sub && <div className="mt-1 text-[12px] text-[var(--color-smoke)]">{sub}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sparkline — tiny trend line, no axes.
// ---------------------------------------------------------------------------
export function Sparkline({
  data,
  color = SERIES,
  className = "h-8 w-24",
}: {
  data: number[];
  color?: string;
  className?: string;
}) {
  const W = 100;
  const H = 32;
  const max = Math.max(1, ...data);
  const min = Math.min(0, ...data);
  const span = max - min || 1;
  const step = data.length > 1 ? W / (data.length - 1) : W;
  const pts = data.map((v, i) => [i * step, H - ((v - min) / span) * (H - 4) - 2]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={className}>
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// AreaLine — single-series area + line with hover crosshair + tooltip.
// ---------------------------------------------------------------------------
type Point = { label: string; value: number };

export function AreaLine({
  data,
  height = 220,
  color = SERIES,
  format = (n: number) => n.toLocaleString(),
  unit = "",
}: {
  data: Point[];
  height?: number;
  color?: string;
  format?: (n: number) => string;
  unit?: string;
}) {
  const ref = useRef<SVGSVGElement | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  const W = 720;
  const H = height;
  const padL = 44;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const max = Math.max(1, ...data.map((d) => d.value));
  const niceMax = niceCeil(max);
  const n = data.length;
  const x = (i: number) => padL + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => padT + plotH - (v / niceMax) * plotH;

  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" ");
  const area = `${line} L${x(n - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${x(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
  const ticks = [0, niceMax / 2, niceMax];

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const rel = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((rel - padL) / plotW) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const gid = `area-${color.replace(/[^a-z0-9]/gi, "")}`;

  return (
    <div className="relative">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none"
        style={{ height }}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.18} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={W - padR} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
            <text x={padL - 8} y={y(t) + 3} textAnchor="end" fontSize={11} fill={AXIS}>
              {format(t)}
            </text>
          </g>
        ))}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {/* x labels: first + last */}
        <text x={x(0)} y={H - 6} textAnchor="start" fontSize={11} fill={AXIS}>
          {data[0]?.label}
        </text>
        <text x={x(n - 1)} y={H - 6} textAnchor="end" fontSize={11} fill={AXIS}>
          {data[n - 1]?.label}
        </text>
        {hover !== null && data[hover] && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + plotH} stroke={AXIS} strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(data[hover].value)} r={4} fill={color} stroke="var(--color-eggshell)" strokeWidth={2} />
          </g>
        )}
      </svg>
      {hover !== null && data[hover] && (
        <Tooltip x={(x(hover) / W) * 100} label={data[hover].label} rows={[[unit || "Value", format(data[hover].value)]]} color={color} />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// TimelineBars — bars over time with per-bar hover tooltip.
// ---------------------------------------------------------------------------
export function TimelineBars({
  data,
  height = 120,
  color = SERIES,
  format = (n: number) => n.toLocaleString(),
  unit = "",
}: {
  data: Point[];
  height?: number;
  color?: string;
  format?: (n: number) => string;
  unit?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const n = data.length || 1;
  return (
    <div className="relative">
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {data.map((d, i) => (
          <button
            key={i}
            type="button"
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            className="group relative flex h-full flex-1 items-end"
            aria-label={`${d.label}: ${format(d.value)}`}
          >
            <span
              className="w-full rounded-t-[4px] transition-opacity"
              style={{
                height: `${(d.value / max) * 100}%`,
                minHeight: d.value ? 3 : 0,
                background: color,
                opacity: hover === null || hover === i ? 1 : 0.35,
              }}
            />
          </button>
        ))}
      </div>
      {hover !== null && data[hover] && (
        <Tooltip
          x={((hover + 0.5) / n) * 100}
          label={data[hover].label}
          rows={[[unit || "Value", format(data[hover].value)]]}
          color={color}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// StatusBreakdown — response-code composition. Fixed status scale + labels.
// ---------------------------------------------------------------------------
export function StatusBreakdown({
  items,
}: {
  items: { code: string; count: number; color: string }[];
}) {
  const total = items.reduce((a, b) => a + b.count, 0) || 1;
  return (
    <div className="space-y-3">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--color-warm-taupe)]">
        {items.map((it) =>
          it.count > 0 ? (
            <div
              key={it.code}
              title={`${it.code}: ${it.count}`}
              style={{
                width: `${(it.count / total) * 100}%`,
                background: it.color,
                boxShadow: "0 0 0 2px var(--color-eggshell)",
              }}
            />
          ) : null
        )}
      </div>
      <div className="space-y-1.5">
        {items.map((it) => (
          <div key={it.code} className="flex items-center gap-2 text-[13px]">
            <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: it.color }} />
            <span className="font-mono text-[var(--color-ink)]">{it.code}</span>
            <span className="text-[var(--color-smoke)]">
              {it.code.startsWith("2") ? "Success" : it.code.startsWith("4") ? "Client error" : "Server error"}
            </span>
            <span className="ml-auto tabular-nums text-[var(--color-graphite)]">
              {it.count.toLocaleString()}
            </span>
            <span className="w-10 text-right tabular-nums text-[var(--color-smoke)]">
              {Math.round((it.count / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// TopPaths — nominal horizontal bars, single hue (identity is the label).
// ---------------------------------------------------------------------------
export function TopPaths({
  rows,
  color = SERIES,
}: {
  rows: { label: string; value: number }[];
  color?: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0)
    return <div className="text-[13px] text-[var(--color-smoke)]">No calls yet.</div>;
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.label} className="relative overflow-hidden rounded-lg">
          <div
            className="absolute inset-y-0 left-0 rounded-lg"
            style={{ width: `${(r.value / max) * 100}%`, background: color, opacity: 0.14 }}
          />
          <div className="relative flex items-center justify-between px-3 py-2 text-[13px]">
            <span className="truncate font-mono text-[var(--color-ink)]">{r.label}</span>
            <span className="tabular-nums text-[var(--color-graphite)]">
              {r.value.toLocaleString()}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tooltip — shared floating readout, anchored by percentage x.
// ---------------------------------------------------------------------------
function Tooltip({
  x,
  label,
  rows,
  color,
}: {
  x: number;
  label: string;
  rows: [string, string][];
  color: string;
}) {
  return (
    <div
      className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded-lg border border-[var(--color-stone)] bg-[var(--color-eggshell)] px-2.5 py-1.5 text-[12px] shadow-[var(--shadow-lift)]"
      style={{ left: `${Math.max(8, Math.min(92, x))}%` }}
    >
      <div className="mb-0.5 font-medium text-[var(--color-ink)]">{label}</div>
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center gap-2 whitespace-nowrap text-[var(--color-smoke)]">
          <span className="h-2 w-2 rounded-full" style={{ background: color }} />
          {k}
          <span className="ml-auto tabular-nums text-[var(--color-graphite)]">{v}</span>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Small helpers.
// ---------------------------------------------------------------------------
function niceCeil(n: number): number {
  if (n <= 0) return 1;
  const mag = Math.pow(10, Math.floor(Math.log10(n)));
  const norm = n / mag;
  const step = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return step * mag;
}

export function ChartCard({
  title,
  right,
  children,
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--color-stone)] bg-[var(--color-eggshell)] p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-[var(--color-ink)]">{title}</span>
        {right}
      </div>
      {children}
    </div>
  );
}
