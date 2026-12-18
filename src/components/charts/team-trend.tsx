"use client";

import { useState } from "react";

export interface TrendPoint {
  label: string; // "Nov"
  fullLabel: string; // "November 2026"
  reviewed: number;
  teamSize: number;
  partial: boolean; // current cycle, not everyone reviewed yet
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
  // Lead with the last finished month. Comparing a half-reviewed month with a
  // full one would show a change that only reflects who was reviewed first.
  const running = points.at(-1)?.partial ? points.at(-1)! : null;
  const leadIdx = running && points.length > 1 ? points.length - 2 : points.length - 1;
  const lead = points[leadIdx];
  const delta = leadIdx > 0 ? vals[leadIdx] - vals[leadIdx - 1] : null;

  const W = 560, H = 210, pl = 34, pr = 24, pt = 14, pb = 28;
  const n = points.length;
  const x = (i: number) => (n === 1 ? (pl + W - pr) / 2 : pl + (i * (W - pl - pr)) / (n - 1));
  const y = (v: number) => pt + ((5 - v) / 4) * (H - pt - pb);

  if (!lead) return <p className="py-10 text-center text-sm text-muted">The trend appears after the first review.</p>;

  // smooth curve through points from..to
  const curve = (from: number, to: number) =>
    vals
      .slice(from, to + 1)
      .map((v, k) => {
        const i = from + k;
        if (k === 0) return `M${x(i)},${y(v)}`;
        const cx = (x(i - 1) + x(i)) / 2;
        return `C${cx},${y(vals[i - 1])} ${cx},${y(v)} ${x(i)},${y(v)}`;
      })
      .join(" ");
  const line = curve(0, leadIdx);
  const area = `${line} L${x(leadIdx)},${H - pb} L${x(0)},${H - pb} Z`;
  const hp = hover !== null ? points[hover] : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-center lg:gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4 lg:flex-col lg:items-start">
        <div>
          <h2 className="mb-2 font-semibold text-ink-900">Team average</h2>
          <p className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-tight text-ink-900 tabular-nums">{vals[leadIdx].toFixed(2)}</span>
            <span className="text-sm text-muted">{lead.fullLabel}</span>
          </p>
          <p className="mt-1 text-sm text-muted">
            {delta === null ? (
              "First month on record"
            ) : (
              <>
                <span className={`font-semibold ${Math.abs(delta) < 0.005 ? "" : delta > 0 ? "text-good" : "text-warn"}`}>
                  {delta >= 0.005 ? "+" : ""}
                  {delta.toFixed(2)}
                </span>{" "}
                vs. {points[leadIdx - 1].label}
              </>
            )}
          </p>
          {running && (
            <p className="mt-1 text-sm text-muted">
              {leadIdx === points.length - 1 ? "Partial: " : `${running.label} so far: ${vals.at(-1)!.toFixed(2)}, `}
              {running.reviewed} of {running.teamSize} reviewed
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

      <div className="relative min-w-0">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseLeave={() => setHover(null)} role="img" aria-label={`Team average by month: ${points.map((p, i) => `${p.fullLabel} ${vals[i].toFixed(2)}${p.partial ? " (partial)" : ""}`).join(", ")}`}>
          <defs>
            <linearGradient id="trend-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--color-glacier-500)" stopOpacity="0.28" />
              <stop offset="1" stopColor="var(--color-glacier-500)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[1, 2, 3, 4, 5].map((v) => (
            <g key={v}>
              <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} stroke="var(--color-frost-200)" strokeDasharray={v === 3 ? "0" : "3 5"} />
              <text x={pl - 10} y={y(v) + 4} textAnchor="end" className="text-[19px] sm:text-[12px] lg:text-[9px]" fill="var(--color-muted)">
                {v}
              </text>
            </g>
          ))}
          {points.map((p, i) => (
            <text key={p.fullLabel} x={x(i)} y={H - 6} textAnchor="middle" className="text-[19px] sm:text-[12px] lg:text-[9px]" fill="var(--color-muted)" fontWeight={hover === i ? 600 : 400}>
              {p.label}
            </text>
          ))}

          <path d={area} fill="url(#trend-area)" />
          <path d={line} fill="none" stroke="var(--color-glacier-600)" strokeWidth="2.5" strokeLinecap="round" />
          {leadIdx < n - 1 && (
            <path d={curve(leadIdx, n - 1)} fill="none" stroke="var(--color-glacier-600)" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
          )}

          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pt} y2={H - pb} stroke="var(--color-glacier-500)" strokeDasharray="3 4" />}
          {vals.map((v, i) => (
            <circle key={i} cx={x(i)} cy={y(v)} r={hover === i || i === leadIdx ? 4.5 : 3} fill="white" stroke="var(--color-glacier-600)" strokeWidth="2.5" />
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
            className="pointer-events-none absolute whitespace-nowrap rounded-xl bg-ink-900 px-3 py-2 text-xs text-white shadow-lg"
            style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(vals[hover]) / H) * 100}%`, marginTop: -12, transform: `translate(${hover === 0 ? -15 : hover === n - 1 ? -85 : -50}%, -100%)` }}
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
