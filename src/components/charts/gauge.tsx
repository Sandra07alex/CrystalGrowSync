/**
 * Semicircle gauge (0–100%) with a needle, inspired by a speedometer /
 * cold-store thermometer. Server-rendered SVG.
 */
export function Gauge({ value, label }: { value: number; label: string }) {
  const v = Math.min(1, Math.max(0, value));
  const cx = 150, cy = 140, r = 110, sw = 26;
  const pt = (t: number, rad = r) => {
    const a = Math.PI * (1 - t); // t=0 -> left, t=1 -> right
    return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)];
  };
  const arc = (t0: number, t1: number, rad = r) => {
    const [x0, y0] = pt(t0, rad);
    const [x1, y1] = pt(t1, rad);
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${rad} ${rad} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const [nx, ny] = pt(v, r - 46);

  return (
    <svg viewBox="0 0 300 160" className="h-auto w-full" role="img" aria-label={`${label}: ${Math.round(v * 100)}%`}>
      <defs>
        <linearGradient id="gauge-fill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="var(--color-glacier-700)" />
          <stop offset="1" stopColor="var(--color-glacier-400)" />
        </linearGradient>
        <pattern id="gauge-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="var(--color-frost-100)" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--color-frost-300)" strokeWidth="2" />
        </pattern>
      </defs>
      {/* track (hatched) + value arc */}
      <path d={arc(0, 1)} fill="none" stroke="url(#gauge-hatch)" strokeWidth={sw} strokeLinecap="round" />
      {v > 0.005 && <path d={arc(0, v)} fill="none" stroke="url(#gauge-fill)" strokeWidth={sw} strokeLinecap="round" />}
      {/* inner dashed ring + hub */}
      <path d={arc(0, 1, r - 40)} fill="none" stroke="var(--color-frost-300)" strokeDasharray="3 5" />
      <path d={arc(0, 1, 30)} fill="none" stroke="var(--color-frost-100)" strokeWidth="18" />
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="var(--color-glacier-600)" strokeWidth="7" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="14" fill="var(--color-glacier-600)" />
      <circle cx={cx} cy={cy} r="5" fill="white" />
    </svg>
  );
}
