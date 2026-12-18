import type { Review } from "@/lib/types";
import { formatDate, formatMonth, isLate, overall } from "@/lib/data";
import { RUBRIC, DIMENSION_KEYS, type DimensionKey } from "@/lib/rubric";
import { Avatar, Delta, ScoreBadge, ScoreMeter } from "@/components/ui";

type Names = Map<string, string>;

function LateTag({ review }: { review: Review }) {
  if (!isLate(review)) return null;
  return <span className="rounded-md bg-score-2/10 px-2 py-0.5 text-xs font-semibold text-warn">Late review</span>;
}

/** The three areas, with the change since the previous review, and optionally your average. */
function Areas({ review: r, prev, averages }: { review: Review; prev: Review | null; averages?: Record<DimensionKey, number> }) {
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {DIMENSION_KEYS.map((k) => {
        const d = prev ? r[k] - prev[k] : 0;
        return (
          <div key={k}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-ink-800">{RUBRIC[k].label}</p>
              <div className="flex items-center gap-1.5">
                {d !== 0 && (
                  <span className={`text-xs font-semibold ${d > 0 ? "text-good" : "text-warn"}`}>
                    <span className="sr-only">{d > 0 ? "up" : "down"} </span>
                    <span aria-hidden>{d > 0 ? "▲" : "▼"}</span>
                    {Math.abs(d)}
                  </span>
                )}
                <ScoreBadge score={r[k]} />
              </div>
            </div>
            <div className="mt-2">
              <ScoreMeter score={r[k]} />
            </div>
            {averages && <p className="mt-1.5 text-xs text-muted">Your average: {averages[k].toFixed(2)}</p>}
          </div>
        );
      })}
    </div>
  );
}

function Feedback({ review: r, names }: { review: Review; names: Names }) {
  const author = names.get(r.manager_id) ?? "Your manager";
  return (
    <figure className="rounded-xl bg-frost-50 p-4 sm:p-5">
      <blockquote className="leading-relaxed text-ink-800">“{r.comment}”</blockquote>
      <figcaption className="mt-3 flex items-center gap-2 text-xs text-muted">
        <Avatar name={author} size="sm" />
        <span>
          <span className="font-medium text-ink-800">{author}</span> · {formatDate(r.created_at)}
        </span>
      </figcaption>
    </figure>
  );
}

/** The newest review in full: feedback first, then the scores behind it. */
export function LatestReview({
  review,
  prev,
  averages,
  names,
}: {
  review: Review;
  prev: Review | null;
  averages: Record<DimensionKey, number>;
  names: Names;
}) {
  const score = overall(review);
  return (
    <section className="min-w-0 rounded-2xl border border-frost-200 bg-white p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Latest review</p>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight text-ink-900">{formatMonth(review.review_month)}</h2>
            <LateTag review={review} />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-3xl font-semibold tracking-tight tabular-nums text-ink-900">{score.toFixed(2)}</span>
          {prev && (
            <span className="text-xs text-muted">
              <Delta value={score - overall(prev)} />
              <br />
              vs. {formatMonth(prev.review_month, "short")}
            </span>
          )}
        </div>
      </header>
      <div className="my-5">
        <Feedback review={review} names={names} />
      </div>
      <Areas review={review} prev={prev} averages={averages} />
    </section>
  );
}

/** Reviews before the latest one, newest first. Each month opens on click. */
export function ReviewTimeline({ reviews, names }: { reviews: Review[]; names: Names }) {
  const earlier = reviews.slice(1);
  if (earlier.length === 0) {
    return (
      <p className="rounded-2xl border border-frost-200 bg-white p-6 text-sm text-muted">
        This is your first review. Earlier months will collect here.
      </p>
    );
  }
  return (
    <ol className="divide-y divide-frost-200 overflow-hidden rounded-2xl border border-frost-200 bg-white">
      {earlier.map((r, i) => {
        const prev = earlier[i + 1] ?? null;
        return (
          <li key={r.id}>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 transition hover:bg-frost-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-glacier-600 sm:px-6 [&::-webkit-details-marker]:hidden">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink-900">{formatMonth(r.review_month)}</h3>
                    <LateTag review={r} />
                  </div>
                  <p className="mt-0.5 truncate text-sm text-muted group-open:hidden">{r.comment}</p>
                </div>
                <Delta value={prev ? overall(r) - overall(prev) : null} />
                <ScoreBadge score={overall(r)} />
                <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 text-muted transition group-open:rotate-180 motion-reduce:transition-none" fill="currentColor" aria-hidden>
                  <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4z" />
                </svg>
              </summary>
              <div className="space-y-5 px-5 pb-6 pt-1 sm:px-6">
                <Feedback review={r} names={names} />
                <Areas review={r} prev={prev} />
              </div>
            </details>
          </li>
        );
      })}
    </ol>
  );
}
