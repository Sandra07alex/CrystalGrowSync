import type { Review } from "@/lib/types";
import { formatDate, formatMonth, isLate, overall } from "@/lib/data";
import { RUBRIC, DIMENSION_KEYS } from "@/lib/rubric";
import { Avatar, Delta, ScoreBadge, ScoreMeter, band } from "@/components/ui";

/**
 * Month-by-month review history, newest first.
 * Each entry shows the overall score and change, the three areas with their
 * own change vs the previous review, the manager's comment and who wrote it.
 */
export function ReviewTimeline({ reviews, names }: { reviews: Review[]; names: Map<string, string> }) {
  return (
    <ol className="relative">
      {reviews.map((r, i) => {
        const prev = reviews[i + 1] ?? null; // newest-first, so the previous review is next
        const score = overall(r);
        const delta = prev ? score - overall(prev) : null;
        const isLatest = i === 0;
        const isLast = i === reviews.length - 1;
        const author = names.get(r.manager_id) ?? "Your manager";
        const b = band(score);

        return (
          <li key={r.id} className="relative flex gap-4 pb-8 last:pb-0 sm:gap-6">
            {/* rail + node */}
            <div className="relative flex w-10 shrink-0 flex-col items-center sm:w-14">
              <span
                className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-[11px] font-bold ring-4 ring-frost-50 sm:h-12 sm:w-12 sm:text-xs ${
                  isLatest ? "bg-ink-900 text-white" : "bg-white text-ink-700 ring-offset-0"
                } ${isLatest ? "" : "border border-frost-300"}`}
              >
                {formatMonth(r.review_month, "short").split(" ")[0].toUpperCase()}
              </span>
              {!isLast && <span className="absolute top-10 h-[calc(100%-2.5rem)] w-px bg-frost-300 sm:top-12 sm:h-[calc(100%-3rem)]" />}
            </div>

            {/* card */}
            <article
              className={`min-w-0 flex-1 rounded-2xl border bg-white p-5 sm:p-6 ${
                isLatest ? "border-glacier-500/40 shadow-[0_8px_24px_-16px_rgb(10_135_196/0.5)]" : "border-frost-200"
              }`}
            >
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink-900">{formatMonth(r.review_month)}</h3>
                    {isLatest && (
                      <span className="eyebrow rounded-full bg-glacier-500/10 px-2 py-0.5 !text-[9px] text-glacier-700">
                        Latest
                      </span>
                    )}
                    {isLate(r) && (
                      <span className="eyebrow rounded-full bg-score-2/10 px-2 py-0.5 !text-[9px] text-[#c9721f]">
                        Late review
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-ink-600/60">Submitted {formatDate(r.created_at)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Delta value={delta} />
                  <span className={`rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums ring-1 ring-inset ${b.chip}`}>
                    {score.toFixed(2)}
                  </span>
                </div>
              </header>

              {/* three areas */}
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {DIMENSION_KEYS.map((k) => {
                  const d = prev ? r[k] - prev[k] : null;
                  return (
                    <div key={k}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-medium text-ink-600">{RUBRIC[k].label}</p>
                        <div className="flex items-center gap-1.5">
                          {d !== null && d !== 0 && (
                            <span className={`text-[10px] font-semibold ${d > 0 ? "text-[#0b8a7e]" : "text-[#c9721f]"}`}>
                              {d > 0 ? "▲" : "▼"}
                              {Math.abs(d)}
                            </span>
                          )}
                          <ScoreBadge score={r[k]} />
                        </div>
                      </div>
                      <div className="mt-1.5">
                        <ScoreMeter score={r[k]} />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* feedback */}
              <figure className="mt-5 rounded-xl bg-frost-50 p-4">
                <blockquote className="text-sm leading-relaxed text-ink-800">“{r.comment}”</blockquote>
                <figcaption className="mt-3 flex items-center gap-2 text-xs text-ink-600/70">
                  <Avatar name={author} size="sm" />
                  <span>
                    <span className="font-medium text-ink-800">{author}</span> · {b.label} month
                  </span>
                </figcaption>
              </figure>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
