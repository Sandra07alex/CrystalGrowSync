import type { ReactNode } from "react";

/* ---------- score helpers ---------- */

const SCORE_STYLES = {
  1: { label: "Critical", chip: "bg-score-1/10 text-score-1 ring-score-1/25", bar: "bg-score-1" },
  2: { label: "Below range", chip: "bg-score-2/10 text-[#c9721f] ring-score-2/30", bar: "bg-score-2" },
  3: { label: "In range", chip: "bg-ink-600/8 text-ink-600 ring-ink-600/15", bar: "bg-score-3" },
  4: { label: "Strong", chip: "bg-score-4/10 text-glacier-700 ring-score-4/25", bar: "bg-score-4" },
  5: { label: "Excellent", chip: "bg-score-5/10 text-[#0b8a7e] ring-score-5/30", bar: "bg-score-5" },
} as const;

/** Maps an average (1.00–5.00) onto the nearest band. */
export function band(score: number) {
  const k = Math.min(5, Math.max(1, Math.round(score))) as keyof typeof SCORE_STYLES;
  return SCORE_STYLES[k];
}

export function ScoreBadge({ score, showLabel = false }: { score: number; showLabel?: boolean }) {
  const b = band(score);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset ${b.chip}`}
    >
      {score.toFixed(score % 1 === 0 ? 0 : 2)}
      {showLabel && <span className="font-medium opacity-80">· {b.label}</span>}
    </span>
  );
}

/** Thin 1–5 meter, like a temperature gauge. */
export function ScoreMeter({ score }: { score: number }) {
  const b = band(score);
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-frost-200">
      <div className={`h-full rounded-full ${b.bar}`} style={{ width: `${(score / 5) * 100}%` }} />
    </div>
  );
}

/** Tiny trend line for 1–5 scores, oldest -> newest. */
export function Sparkline({ values, className = "h-8 w-24" }: { values: number[]; className?: string }) {
  if (values.length < 2) return <span className="text-xs text-ink-600/40">—</span>;
  const w = 96, h = 32, pad = 3;
  const x = (i: number) => pad + (i * (w - pad * 2)) / (values.length - 1);
  const y = (v: number) => h - pad - ((v - 1) / 4) * (h - pad * 2);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const last = values[values.length - 1];
  const up = last >= values[0];
  const color = up ? "var(--color-score-5)" : "var(--color-score-2)";
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} aria-hidden>
      <line x1={pad} x2={w - pad} y1={y(3)} y2={y(3)} stroke="var(--color-frost-200)" strokeDasharray="2 3" />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(values.length - 1)} cy={y(last)} r="2.5" fill={color} />
    </svg>
  );
}

export function Delta({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-ink-600/40">—</span>;
  const flat = Math.abs(value) < 0.005;
  const cls = flat ? "text-ink-600/60" : value > 0 ? "text-[#0b8a7e]" : "text-[#c9721f]";
  return (
    <span className={`text-xs font-semibold tabular-nums ${cls}`}>
      {flat ? "±0.00" : `${value > 0 ? "▲" : "▼"} ${Math.abs(value).toFixed(2)}`}
    </span>
  );
}

/* ---------- layout primitives ---------- */

export function StatCard({
  eyebrow,
  value,
  hint,
  icon,
  accent = false,
}: {
  eyebrow: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: ReactNode;
  accent?: boolean;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-5 ${
        accent
          ? "border-ink-800 bg-ink-900 text-white"
          : "border-frost-200 bg-white text-ink-900"
      }`}
    >
      <div className="flex items-start justify-between">
        <p className={`eyebrow ${accent ? "text-glacier-300" : "text-ink-600/70"}`}>{eyebrow}</p>
        {icon && <span className={accent ? "text-glacier-400" : "text-glacier-500"}>{icon}</span>}
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
      {hint && (
        <p className={`mt-1 text-xs ${accent ? "text-frost-300/80" : "text-ink-600/70"}`}>{hint}</p>
      )}
    </div>
  );
}

export function SectionTitle({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow text-glacier-600">{eyebrow}</p>}
        <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink-900">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  // stable hue per person, kept within the cool part of the palette
  const hues = ["bg-ink-700", "bg-glacier-700", "bg-ink-600", "bg-glacier-600", "bg-ink-800"];
  const hue = hues[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length];
  const sz = size === "sm" ? "h-8 w-8 text-[11px]" : size === "lg" ? "h-14 w-14 text-base" : "h-10 w-10 text-xs";
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white ${hue} ${sz}`}
    >
      {initials}
    </span>
  );
}

/* ---------- icons (inline, no dependency) ---------- */

const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const Icon = {
  users: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...s}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...s}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <path d="m22 4-10 10.01-3-3" />
    </svg>
  ),
  gauge: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...s}>
      <path d="M12 14 16 10" />
      <path d="M3.34 19a10 10 0 1 1 17.32 0" />
    </svg>
  ),
  alert: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...s}>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  ),
  trendUp: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...s}>
      <path d="m22 7-8.5 8.5-5-5L2 17" />
      <path d="M16 7h6v6" />
    </svg>
  ),
  calendar: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...s}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  ),
  star: (
    <svg viewBox="0 0 24 24" className="h-5 w-5" {...s}>
      <path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" />
    </svg>
  ),
  logout: (
    <svg viewBox="0 0 24 24" className="h-4 w-4" {...s}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
    </svg>
  ),
};
