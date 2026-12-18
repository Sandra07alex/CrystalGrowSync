import { overall } from "@/lib/data";
import { DIMENSION_KEYS, RUBRIC } from "@/lib/rubric";
import type { Review } from "@/lib/types";
import type { Slide } from "@/components/charts/chart-slider";
import { TrendChart } from "@/components/trend-chart";

/**
 * One graph per slide: overall first, then each area. `reviews` is newest first;
 * a trend needs two of them, so fewer gives no slides.
 * Pass `name` when someone other than the employee is reading.
 */
export function scoreSlides(reviews: Review[], { name, compact }: { name?: string; compact?: boolean } = {}): Slide[] {
  if (reviews.length < 2) return [];
  const latest = reviews[0];
  const oldestFirst = [...reviews].reverse();
  const shared = { averageLabel: name ? `${name}’s average` : "Your average", compact };
  return [
    {
      key: "overall",
      label: "Overall",
      content: (
        <TrendChart
          {...shared}
          label="Overall score"
          points={oldestFirst.map((r) => ({ month: r.review_month, value: overall(r) }))}
          note={`The average of ${name ? "the" : "your"} three areas each month.`}
        />
      ),
    },
    ...DIMENSION_KEYS.map((k) => ({
      key: k,
      label: RUBRIC[k].label,
      content: (
        <TrendChart
          {...shared}
          label={RUBRIC[k].label}
          points={oldestFirst.map((r) => ({ month: r.review_month, value: r[k] }))}
          note={RUBRIC[k].levels[latest[k]]}
        />
      ),
    })),
  ];
}
