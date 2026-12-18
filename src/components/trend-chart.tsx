"use client";

import { useState } from "react";
import { DIMENSION_KEYS, RUBRIC, type DimensionKey } from "@/lib/rubric";

export type ScorePoint = { month: string; overall: number } & Record<DimensionKey, number>;

type SeriesKey = "overall" | DimensionKey;
const SERIES: { key: SeriesKey; label: string }[] = [
  { key: "overall", label: "Overall" },
  ...DIMENSION_KEYS.map((key) => ({ key, label: RUBRIC[key].label })),
];

function shortMonth(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
}

/** Score history, one line at a time so lines never overlap. `points` must be oldest -> newest. */
export function TrendChart({ points }: { points: ScorePoint[] }) {
  const [series, setSeries] = useState<SeriesKey>("overall");

  if (points.length < 2) {
    return <p className="py-8 text-center text-sm text-muted">Your trend chart appears after your second review.</p>;
  }

  const W = 360, H = 200;
  const pad = { l: 26, r: 18, t: 20, b: 28 };
  const n = points.length;
  const vals = points.map((p) => p[series]);
  const inset = 16; // keeps the first value label clear of the axis numbers
  const x = (i: number) => pad.l + inset + (i * (W - pad.l - pad.r - inset)) / (n - 1);
  const y = (v: number) => pad.t + ((5 - v) / 4) * (H - pad.t - pad.b);
  const path = vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  // label every month when few, otherwise every other one (keep the last)
  const showLabel = (i: number) => n <= 7 || i % 2 === (n - 1) % 2;
  const label = SERIES.find((s) => s.key === series)!.label;
  const show = (v: number) => v.toFixed(v % 1 === 0 ? 0 : 2);

  return (
    <div>
      <div role="group" aria-label="Score to show" className="flex flex-wrap gap-1.5">
        {SERIES.map((s) => (
          <button
            key={s.key}
            type="button"
            aria-pressed={series === s.key}
            onClick={() => setSeries(s.key)}
            className={`min-h-10 rounded-lg px-3 text-xs font-semibold transition ${
              series === s.key ? "bg-ink-900 text-white" : "bg-frost-50 text-ink-600 hover:bg-frost-100"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-4 h-auto w-full"
        role="img"
        aria-label={`${label} by month: ${points.map((p, i) => `${shortMonth(p.month)} ${show(vals[i])}`).join(", ")}`}
      >
        {/* "in range" zone between 3 and 5 */}
        <rect x={pad.l} y={y(5)} width={W - pad.l - pad.r} height={y(3) - y(5)} fill="var(--color-frost-100)" opacity="0.6" />
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--color-frost-200)" strokeDasharray={v === 3 ? "0" : "2 4"} />
            <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-muted)">
              {v}
            </text>
          </g>
        ))}
        {points.map((p, i) =>
          showLabel(i) ? (
            <text key={p.month} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--color-muted)">
              {shortMonth(p.month)}
            </text>
          ) : null,
        )}

        <path d={path} fill="none" stroke="var(--color-glacier-600)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {vals.map((v, i) => (
          <g key={points[i].month}>
            <circle cx={x(i)} cy={y(v)} r={i === n - 1 ? 4.5 : 3} fill="white" stroke="var(--color-glacier-600)" strokeWidth="2" />
            {showLabel(i) && (
              <text x={x(i)} y={y(v) - 9} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--color-ink-900)">
                {show(v)}
              </text>
            )}
          </g>
        ))}
      </svg>
      <p className="mt-2 text-xs text-muted">The shaded area is in range, 3.0 to 5.0.</p>
    </div>
  );
}
