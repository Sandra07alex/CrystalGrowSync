import { Delta, ScoreBadge } from "@/components/ui";

function shortMonth(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
}

type Point = { month: string; value: number };

const show = (v: number) => v.toFixed(v % 1 === 0 ? 0 : 2);

function Plot({ label, points, height: H, className }: { label: string; points: Point[]; height: number; className: string }) {
  const W = 560, pl = 34, pr = 24;
  const short = H < 150;
  const pt = short ? 16 : 28, pb = short ? 20 : 28;
  const n = points.length;
  const vals = points.map((p) => p.value);
  const inset = 20; // keeps the first value label clear of the axis numbers
  const x = (i: number) => pl + inset + (i * (W - pl - pr - inset)) / (n - 1);
  const y = (v: number) => pt + ((5 - v) / 4) * (H - pt - pb);
  const path = vals.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  // label every month when few, otherwise every other one (keep the last)
  const showLabel = (i: number) => n <= 6 || i % 2 === (n - 1) % 2;
  // in svg units: larger on phones, where the drawing is scaled down
  const textSize = "text-[19px] sm:text-[12px] lg:text-[9px]";

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={`h-auto w-full ${className}`}
      role="img"
      aria-label={`${label} by month: ${points.map((p) => `${shortMonth(p.month)} ${show(p.value)}`).join(", ")}`}
    >
      {/* "in range" zone between 3 and 5 */}
      <rect x={pl} y={y(5)} width={W - pl - pr} height={y(3) - y(5)} fill="var(--color-frost-100)" opacity="0.6" />
      {(short ? [1, 3, 5] : [1, 2, 3, 4, 5]).map((v) => (
        <g key={v}>
          <line x1={pl} x2={W - pr} y1={y(v)} y2={y(v)} stroke="var(--color-frost-200)" strokeDasharray={v === 3 ? "0" : "3 5"} />
          <text x={pl - 10} y={y(v) + 4} textAnchor="end" className={textSize} fill="var(--color-muted)">
            {v}
          </text>
        </g>
      ))}
      <path d={path} fill="none" stroke="var(--color-glacier-600)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {vals.map((v, i) => (
        <g key={points[i].month}>
          <circle cx={x(i)} cy={y(v)} r={i === n - 1 ? 4.5 : 3} fill="white" stroke="var(--color-glacier-600)" strokeWidth="2" />
          {showLabel(i) && (
            <>
              <text x={x(i)} y={y(v) - (short ? 7 : 10)} textAnchor="middle" className={`${textSize} font-semibold`} fill="var(--color-ink-900)">
                {show(v)}
              </text>
              <text x={x(i)} y={H - 6} textAnchor="middle" className={textSize} fill="var(--color-muted)">
                {shortMonth(points[i].month)}
              </text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

/** One score over time, with its latest value beside it. `points` must be oldest -> newest, two or more. */
export function TrendChart({
  label,
  points,
  note,
  averageLabel = "Your average",
  compact = false,
}: {
  label: string;
  points: Point[];
  note?: string;
  averageLabel?: string;
  /** Shorter on wide screens, for pages where the chart is context and not the main thing. */
  compact?: boolean;
}) {
  const n = points.length;
  const vals = points.map((p) => p.value);
  const last = vals[n - 1];
  const average = vals.reduce((a, b) => a + b, 0) / n;

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-center lg:gap-10">
      <div>
        <h2 className="font-semibold text-ink-900">{label}</h2>
        <p className="mt-2 flex items-center gap-3">
          <span className="text-4xl font-semibold tracking-tight tabular-nums text-ink-900">{show(last)}</span>
          <ScoreBadge score={last} showLabel />
        </p>
        <p className="mt-2 text-sm text-muted">
          <Delta value={last - vals[n - 2]} /> vs. {shortMonth(points[n - 2].month)}
        </p>
        <p className="mt-1 text-sm text-muted">{averageLabel}: {average.toFixed(2)}</p>
        {note && <p className="mt-4 text-sm leading-relaxed text-ink-700">{note}</p>}
      </div>

      <div className="min-w-0">
        {compact ? (
          <>
            {/* the short plot is only readable when it is wide */}
            <Plot label={label} points={points} height={210} className="lg:hidden" />
            <Plot label={label} points={points} height={112} className="hidden lg:block" />
          </>
        ) : (
          <Plot label={label} points={points} height={210} className="" />
        )}
        <p className="mt-2 text-xs text-muted">The shaded area is in range, 3.0 to 5.0.</p>
      </div>
    </div>
  );
}
