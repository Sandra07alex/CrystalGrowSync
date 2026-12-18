const BAND = [
  { label: "Critical", fill: "var(--color-score-1)" },
  { label: "Below", fill: "var(--color-score-2)" },
  { label: "In range", fill: "var(--color-score-3)" },
  { label: "Strong", fill: "var(--color-score-4)" },
  { label: "Excellent", fill: "var(--color-score-5)" },
];

/**
 * Bar chart of how many people sit in each score band (1–5, by latest overall).
 * The largest band is drawn solid; the rest are soft tints.
 */
export function ScoreDistribution({ counts }: { counts: number[] }) {
  const W = 320, H = 250, padB = 34, padT = 22;
  const max = Math.max(1, ...counts);
  const top = counts.indexOf(Math.max(...counts));
  const slot = W / counts.length;
  const barW = slot * 0.62;
  const h = (c: number) => (c / max) * (H - padB - padT);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Team score distribution">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <line key={f} x1="0" x2={W} y1={padT + (H - padB - padT) * (1 - f)} y2={padT + (H - padB - padT) * (1 - f)} stroke="var(--color-frost-200)" strokeDasharray="4 5" />
      ))}
      {counts.map((c, i) => {
        const x = i * slot + (slot - barW) / 2;
        const bh = Math.max(c ? h(c) : 0, 4);
        const y = H - padB - bh;
        const strong = i === top && c > 0;
        return (
          <g key={i}>
            <title>{`${BAND[i].label} (${i + 1}): ${c} ${c === 1 ? "person" : "people"}`}</title>
            <rect x={x} y={y} width={barW} height={bh} rx="10" fill={BAND[i].fill} opacity={strong ? 1 : c ? 0.22 : 0.1} />
            <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-ink-900)" opacity={c ? 1 : 0.3}>
              {c}
            </text>
            <text x={x + barW / 2} y={H - 16} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-ink-700)">
              {i + 1}
            </text>
            <text x={x + barW / 2} y={H - 3} textAnchor="middle" fontSize="9" fill="var(--color-ink-600)" opacity="0.7">
              {BAND[i].label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
