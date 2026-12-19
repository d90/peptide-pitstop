"use client";
/**
 * Body composition chart — weight (kg) trend over the window, auto-scaled with
 * headroom so day-to-day variation is visible, with an area fill (PlasmaChart
 * idiom) and the latest weight + window delta labelled.
 *
 * NOTE: bodyFat% is intentionally not shown — the committed WeightPoint series
 * (src/lib/wearable-series.ts) only carries weightKg. Surfacing bodyFat would
 * need an additive field on that series + its test (see handoff notes).
 */
import { useState } from "react";
import type { WeightPoint } from "@/lib/wearable-series";
import { extent, formatDayKeyShort, buildLinePath, type XY } from "@/lib/wearable-chart";
import { ChartCard, ChartEmpty, Legend, SourceDots, sourceLegendItems } from "./chart-ui";
import { kgToUnit } from "@/lib/units";
import { useWeightUnit } from "@/components/WeightUnitProvider";

const WIDTH = 600;
const HEIGHT = 170;
const PAD = { top: 14, right: 14, bottom: 28, left: 34 };

/** Scales report grams; show weight to 0.1 kg everywhere on this card. */
const kg = (v: number) => v.toFixed(1);

/** Index of the point whose x is nearest `x` (viewBox units), points evenly spaced from `left`. */
export function nearestPointIndex(x: number, count: number, left: number, step: number): number {
  if (count <= 1 || step <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round((x - left) / step)));
}

/** "18 Dec 2026" from "2026-12-18". */
function fullDayLabel(key: string): string {
  return `${formatDayKeyShort(key)} ${key.slice(0, 4)}`;
}

export function BodyCompositionChart({ weight: weightKg, detailHref }: { weight: WeightPoint[]; detailHref?: string }) {
  const wu = useWeightUnit();
  const [hover, setHover] = useState<number | null>(null);
  // Display-only conversion; the series stays kg upstream.
  const weight = weightKg.map((w) => ({ ...w, weightKg: kgToUnit(w.weightKg, wu) }));
  if (weight.length === 0) {
    return <ChartCard title="Body composition"><ChartEmpty /></ChartCard>;
  }

  const latest = weight[weight.length - 1].weightKg;
  const first = weight[0].weightKg;
  const delta = weight.length >= 2 ? Math.round((latest - first) * 10) / 10 : null;
  const deltaStr = delta == null ? null : `${delta > 0 ? "+" : ""}${delta.toFixed(1)} ${wu}`;

  if (weight.length === 1) {
    // One weigh-in in the window: show it with its date, and keep the link to the
    // longer trend — the history is there, just not in this week.
    return (
      <ChartCard title="Body composition" sub="weight" href={detailHref}>
        <p className="font-mono text-2xl font-semibold tabular-nums text-ink">
          {kg(latest)}
          <span className="ml-1 text-xs font-normal text-muted">{wu}</span>
        </p>
        <p className="mt-1 text-xs text-muted">
          One weigh-in this week ({formatDayKeyShort(weight[0].date)}).
          {detailHref ? " Open View for the longer trend." : ""}
        </p>
      </ChartCard>
    );
  }

  const ex = extent(weight.map((w) => w.weightKg))!;
  const pad = (ex.max - ex.min) * 0.15 || 1;
  const lo = ex.min - pad;
  const hi = ex.max + pad;

  const chartW = WIDTH - PAD.left - PAD.right;
  const chartH = HEIGHT - PAD.top - PAD.bottom;
  const bottomY = HEIGHT - PAD.bottom;
  const stepX = chartW / (weight.length - 1);
  const xFor = (i: number) => PAD.left + i * stepX;
  const yFor = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo)) * chartH;

  const pts: XY[] = weight.map((w, i) => ({ x: xFor(i), y: yFor(w.weightKg) }));
  const linePath = buildLinePath(pts);
  const areaPath =
    `M${pts[0].x.toFixed(1)},${bottomY} ` +
    pts.map((p) => `L${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") +
    ` L${pts[pts.length - 1].x.toFixed(1)},${bottomY} Z`;

  return (
    <ChartCard
      title="Body composition"
      href={detailHref}
      sub={`${kg(latest)} ${wu}${deltaStr ? ` · ${deltaStr}` : ""}`}
    >
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-label="Weight trend"
        className="w-full touch-pan-y"
        style={{ height: "auto" }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          if (r.width === 0) return;
          setHover(nearestPointIndex(((e.clientX - r.left) / r.width) * WIDTH, weight.length, PAD.left, stepX));
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="weight-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity="0.22" />
            <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Y axis: min / max weight labels */}
        <text x={PAD.left - 4} y={yFor(ex.max) + 3} fontSize="9" fill="rgb(var(--muted))" textAnchor="end">{kg(ex.max)}</text>
        <text x={PAD.left - 4} y={yFor(ex.min) + 3} fontSize="9" fill="rgb(var(--muted))" textAnchor="end">{kg(ex.min)}</text>

        <path d={areaPath} fill="url(#weight-area-grad)" />
        <path d={linePath} fill="none" stroke="rgb(var(--accent))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

        {/* X-axis baseline + first/last date */}
        <line x1={PAD.left} y1={bottomY} x2={WIDTH - PAD.right} y2={bottomY} stroke="rgb(var(--muted))" strokeWidth="0.5" strokeOpacity="0.4" />
        <SourceDots sources={weight.map((w) => w.source)} xAt={(i) => PAD.left + i * stepX} y={bottomY + 9} />
        <text x={PAD.left} y={HEIGHT - 6} fontSize="9" fill="rgb(var(--muted))">{formatDayKeyShort(weight[0].date)}</text>
        <text x={WIDTH - PAD.right} y={HEIGHT - 6} fontSize="9" fill="rgb(var(--muted))" textAnchor="end">{formatDayKeyShort(weight[weight.length - 1].date)}</text>
        {hover != null && weight[hover] && (() => {
          const hp = pts[hover];
          const label = `${fullDayLabel(weight[hover].date)} · ${kg(weight[hover].weightKg)} ${wu}`;
          const boxW = label.length * 5.6 + 12;
          const boxX = Math.min(Math.max(hp.x - boxW / 2, PAD.left), WIDTH - PAD.right - boxW);
          const boxY = hp.y > PAD.top + 34 ? hp.y - 30 : hp.y + 10;
          return (
            <g pointerEvents="none" data-testid="weight-hover">
              <line x1={hp.x} y1={PAD.top} x2={hp.x} y2={bottomY} stroke="rgb(var(--muted))" strokeWidth="0.75" strokeOpacity="0.5" strokeDasharray="3 3" />
              <circle cx={hp.x} cy={hp.y} r="3.5" fill="rgb(var(--accent))" stroke="rgb(var(--bg))" strokeWidth="1.5" />
              <rect x={boxX} y={boxY} width={boxW} height="20" rx="4" fill="rgb(var(--surface))" stroke="rgb(var(--line))" strokeOpacity="0.3" />
              <text x={boxX + boxW / 2} y={boxY + 13.5} fontSize="10" fill="rgb(var(--ink))" textAnchor="middle" className="tabular-nums">{label}</text>
            </g>
          );
        })()}
      </svg>
      {sourceLegendItems(weight.map((w) => w.source)).length > 0 && (
        <Legend items={sourceLegendItems(weight.map((w) => w.source))} />
      )}
    </ChartCard>
  );
}
