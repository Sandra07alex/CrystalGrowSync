import type { Review } from "@/lib/types";

const SERIES = [
  { key: "output_quality", label: "Output Quality", color: "var(--color-glacier-500)" },
  { key: "attendance", label: "Attendance", color: "var(--color-score-5)" },
  { key: "teamwork", label: "Teamwork", color: "var(--color-score-2)" },
] as const;

function shortMonth(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
}

/**
 * Score history chart (server-rendered SVG, no chart library).
 * Thin lines: the three areas. Thick line: overall average.
 * `reviews` must be oldest -> newest.
 */
export function TrendChart({ reviews }: { reviews: Review[] }) {
  if (reviews.length < 2) {
    return (
      <p className="py-8 text-center text-sm text-ink-600/60">
        Your trend chart appears after your second review.
      </p>
    );
  }

  const W = 360, H = 200;
  const pad = { l: 26, r: 14, t: 14, b: 26 };
  const n = reviews.length;
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / (n - 1);
  const y = (v: number) => pad.t + ((5 - v) / 4) * (H - pad.t - pad.b);
  const path = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const overall = reviews.map((r) => Number(r.overall_score));
  // label every month when few, otherwise every other one (keep the last)
  const showLabel = (i: number) => n <= 7 || i % 2 === (n - 1) % 2;

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Score trend by month">
        {/* "in range" band between 3 and 5 */}
        <rect x={pad.l} y={y(5)} width={W - pad.l - pad.r} height={y(3) - y(5)} fill="var(--color-frost-100)" opacity="0.6" />
        {[1, 2, 3, 4, 5].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--color-frost-200)" strokeDasharray={v === 3 ? "0" : "2 4"} />
            <text x={pad.l - 8} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="var(--color-ink-600)" opacity="0.6">
              {v}
            </text>
          </g>
        ))}
        {reviews.map((r, i) =>
          showLabel(i) ? (
            <text key={r.id} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--color-ink-600)" opacity="0.7">
              {shortMonth(r.review_month)}
            </text>
          ) : null,
        )}

        {SERIES.map((s) => (
          <path
            key={s.key}
            d={path(reviews.map((r) => r[s.key]))}
            fill="none"
            stroke={s.color}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.75"
          />
        ))}

        <path d={path(overall)} fill="none" stroke="var(--color-ink-900)" strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />
        {overall.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={i === n - 1 ? 4 : 2.75} fill="white" stroke="var(--color-ink-900)" strokeWidth="2" />
        ))}
      </svg>

      <figcaption className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-600/80">
        <span className="flex items-center gap-1.5">
          <span className="h-[3px] w-4 rounded-full bg-ink-900" /> Overall
        </span>
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} /> {s.label}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
