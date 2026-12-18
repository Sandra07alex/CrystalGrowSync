import { SCORE_STYLES } from "@/components/ui";

/** How many people sit in each score band, best first. `counts[0]` is band 1. */
export function ScoreDistribution({ counts }: { counts: number[] }) {
  const max = Math.max(1, ...counts);
  return (
    <ul className="space-y-4 lg:space-y-6">
      {([5, 4, 3, 2, 1] as const).map((level) => {
        const c = counts[level - 1];
        return (
          <li key={level} className="grid grid-cols-[6.5rem_1fr_1.5rem] items-center gap-3 text-sm">
            <span className="text-ink-700">{SCORE_STYLES[level].label}</span>
            <span aria-hidden className="h-4 overflow-hidden rounded-full bg-frost-100">
              <span className={`block h-full rounded-full ${SCORE_STYLES[level].bar}`} style={{ width: `${(c / max) * 100}%` }} />
            </span>
            <span className="text-right font-semibold tabular-nums text-ink-900">{c}</span>
          </li>
        );
      })}
    </ul>
  );
}
