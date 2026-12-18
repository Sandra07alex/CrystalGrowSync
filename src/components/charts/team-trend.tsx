"use client";

import { useState } from "react";

export interface TrendPoint {
  label: string; // "Nov"
  fullLabel: string; // "November 2026"
  reviewed: number;
  teamSize: number;
  overall: number;
  output_quality: number;
  attendance: number;
  teamwork: number;
}

const METRICS = [
  { key: "overall", label: "Overall" },
  { key: "output_quality", label: "Output Quality" },
  { key: "attendance", label: "Attendance" },
  { key: "teamwork", label: "Teamwork" },
] as const;
type MetricKey = (typeof METRICS)[number]["key"];

/** Team average per month for a chosen metric: area chart with hover tooltips. */
export function TeamTrend({ points }: { points: TrendPoint[] }) {
  const [metric, setMetric] = useState<MetricKey>("overall");
  const [hover, setHover] = useState<number | null>(null);

  const vals = points.map((p) => p[metric]);
  const last = vals.at(-1) ?? 0;
  const prev = vals.at(-2);
  const delta = prev !== undefined ? last - prev : null;

  const W = 560, H = 210, pl = 34, pr = 14, pt = 14, pb = 28;
  const n = points.length;
  const x = (i: number) => (n === 1 ? (pl + W - pr) / 2 : pl + (i * (W - pl - pr)) / (n - 1));
  const y = (v: number) => pt + ((5 - v) / 4) * (H - pt - pb);

  // smooth path (monotone-ish cubic through points)
  const line = vals
    .map((v, i) => {
      if (i === 0) return `M${x(0)},${y(v)}`;
      const cx = (x(i - 1) + x(i)) / 2;
      return `C${cx},${y(vals[i - 1])} ${cx},${y(v)} ${x(i)},${y(v)}`;
    })
    .join(" ");
  const area = `${line} L${x(n - 1)},${H - pb} L${x(0)},${H - pb} Z`;
  const hp = hover !== null ? points[hover] : null;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-4xl font-semibold tracking-tight text-ink-900 tabular-nums">{last.toFixed(2)}</p>
          <p className="mt-1 text-sm text-ink-600/70">
            {delta === null ? (
              "First month on record"
            ) : (
              <>
                <span className={delta >= 0 ? "font-semibold text-[#0b8a7e]" : "font-semibold text-[#c9721f]"}>
                  {delta >= 0 ? "+" : ""}
                  {delta.toFixed(2)}
                </span>{" "}
                vs. last month
              </>
            )}
          </p>
          {points.length > 0 && points.at(-1)!.reviewed < points.at(-1)!.teamSize && (
            <p className="mt-1 inline-flex items-center gap-1.5 rounded-md bg-glacier-500/10 px-2 py-0.5 text-[11px] font-medium text-glacier-700">
              {points.at(-1)!.label}: {points.at(-1)!.reviewed}/{points.at(-1)!.teamSize} reviewed so far
            </p>
          )}
        </div>
        <label className="relative">
          <span className="sr-only">Metric</span>
          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value as MetricKey)}
            className="appearance-none rounded-xl border border-frost-200 bg-white py-2 pl-3.5 pr-9 text-sm font-medium text-ink-900 shadow-sm focus:border-glacier-500 focus:outline-none focus:ring-4 focus:ring-glacier-500/15"
          >
            {METRICS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-600" fill="currentColor" aria-hidden>
            <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
          </svg>
        </label>
      </div>

      <div className="relative mt-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseLeave={() => setHover(null)} role="img" aria-label="Team average by month">
          <defs>
            <linearGradient id="trend-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--color-glacier-500)" stopOpacity="0.28" />
              <stop offset="1" stopColor="var(--color-glacier-500)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[1, 2, 3, 4, 5].map((v) => (
            <g key={v}>
              <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} stroke="var(--color-frost-200)" strokeDasharray={v === 3 ? "0" : "3 5"} />
              <text x={pl - 10} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-ink-600)" opacity="0.6">
                {v}.0
              </text>
            </g>
          ))}
          {points.map((p, i) => (
            <text key={p.fullLabel} x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fill="var(--color-ink-600)" opacity={hover === i ? 1 : 0.7} fontWeight={hover === i ? 600 : 400}>
              {p.label}
            </text>
          ))}

          <path d={area} fill="url(#trend-area)" />
          <path d={line} fill="none" stroke="var(--color-glacier-600)" strokeWidth="2.5" strokeLinecap="round" />

          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pt} y2={H - pb} stroke="var(--color-glacier-500)" strokeDasharray="3 4" />}
          {vals.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={hover === i || i === n - 1 ? 5.5 : 3.5} fill="white" stroke="var(--color-glacier-600)" strokeWidth="2.5" />
          ))}

          {/* hover hit-areas */}
          {points.map((p, i) => {
            const half = n === 1 ? W / 2 : (W - pl - pr) / (n - 1) / 2;
            return (
              <rect
                key={p.fullLabel}
                x={x(i) - half}
                y={0}
                width={half * 2}
                height={H}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
              />
            );
          })}
        </svg>

        {hp && hover !== null && (
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-xl bg-ink-900 px-3 py-2 text-xs text-white shadow-lg"
            style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(vals[hover]) / H) * 100}%`, marginTop: -12 }}
          >
            <p className="font-semibold">{hp.fullLabel}</p>
            <p className="mt-0.5 tabular-nums text-frost-200">
              {METRICS.find((m) => m.key === metric)!.label}: <span className="font-semibold text-white">{vals[hover].toFixed(2)}</span>
            </p>
            <p className="tabular-nums text-frost-300/80">
              {hp.reviewed}/{hp.teamSize} reviewed
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
