import type { GrowthPlan, PlanGoal } from "@/lib/ai/types";
import type { Review, Score } from "@/lib/types";

// Progress is arithmetic on real review scores. The AI is never asked for it.

export type ProgressStatus = "waiting" | "reached" | "holding" | "slipped";

export interface GoalProgress extends PlanGoal {
  baseline: Score;
  /** One step up from the baseline, or keep a 5. */
  target: number;
  /** Scores from reviews after the plan was made, oldest first. */
  since: { month: string; score: Score }[];
  status: ProgressStatus;
}

/** @param until last month that counts, e.g. when a newer plan took over */
export function planProgress(plan: GrowthPlan, reviews: Review[], until?: string): GoalProgress[] {
  const base = reviews.find((r) => r.review_month === plan.based_on_month);
  if (!base) return [];
  const later = reviews
    .filter((r) => r.review_month > plan.based_on_month && (!until || r.review_month <= until))
    .sort((a, b) => a.review_month.localeCompare(b.review_month));

  return plan.goals.map((g) => {
    const baseline = base[g.area];
    const target = Math.min(5, baseline + 1);
    const since = later.map((r) => ({ month: r.review_month, score: r[g.area] }));
    const latest = since.at(-1)?.score;
    const status: ProgressStatus =
      latest === undefined
        ? "waiting"
        : latest >= target
          ? "reached"
          : latest === baseline
            ? "holding"
            : "slipped";
    return { ...g, baseline, target, since, status };
  });
}
