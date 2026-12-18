"use client";

import { useState, useTransition } from "react";
import { coachReview } from "@/app/actions/ai";
import { AiTag, Months, Spinner } from "@/components/ai/parts";
import type { ReviewCoaching } from "@/lib/ai/types";
import { DIMENSION_KEYS, RUBRIC, type DimensionKey } from "@/lib/rubric";

const KIND = {
  strength: { label: "Strength", cls: "text-[#0b8a7e]" },
  concern: { label: "Needs attention", cls: "text-[#c9721f]" },
  trend: { label: "Pattern", cls: "text-glacier-700" },
} as const;

const ISSUE = {
  mismatch: "Does not match the score",
  vague: "Too vague to act on",
  tone: "Could read as harsh or unfair",
} as const;

export function ReviewCoach({
  employeeId,
  firstName,
  month,
  scores,
  comment,
  onUse,
}: {
  employeeId: string;
  firstName: string;
  month: string;
  scores: Partial<Record<DimensionKey, number>>;
  comment: string;
  onUse: (text: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ coaching: ReviewCoaching; basis: string } | null>(null);
  // The manager's own words from before "Use this draft", so it can be undone.
  const [replaced, setReplaced] = useState<string | null>(null);

  const ready = Boolean(month) && DIMENSION_KEYS.every((k) => scores[k]);
  const basis = JSON.stringify([month, DIMENSION_KEYS.map((k) => scores[k])]);
  const stale = result !== null && result.basis !== basis;
  const coaching = result?.coaching;
  const used = coaching !== undefined && comment === coaching.suggestedFeedback;

  function analyse() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await coachReview(employeeId, { month, scores, comment });
        if (res.ok) {
          setResult({ coaching: res.coaching, basis });
          setReplaced(null);
        } else setError(res.error);
      } catch {
        setError("Could not reach the server. Please try again.");
      }
    });
  }

  return (
    <section aria-label="AI review coach" className="rounded-2xl border border-glacier-500/30 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-md">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-ink-900">Review coach</h3>
            <AiTag />
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-600/80">
            Compares these scores and your draft with {firstName}&apos;s earlier reviews. You decide the scores and the
            final wording.
          </p>
        </div>
        <button
          type="button"
          onClick={analyse}
          disabled={!ready || pending}
          className="inline-flex items-center gap-2 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-800 focus:outline-none focus:ring-4 focus:ring-glacier-500/25 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending && <Spinner />}
          {pending ? "Analysing…" : coaching ? "Analyse again" : "Analyse review"}
        </button>
      </div>

      <div aria-live="polite">
        {!ready && !coaching && <p className="mt-3 text-xs text-ink-600/60">Score all three areas to start.</p>}
        {error && <p className="mt-4 rounded-xl bg-score-1/10 px-4 py-3 text-sm text-score-1">{error}</p>}
        {stale && !pending && (
          <p className="mt-4 rounded-xl bg-score-2/10 px-4 py-3 text-sm text-[#9a5413]">
            The month or scores changed after this analysis. Analyse again to refresh it.
          </p>
        )}
      </div>

      {coaching && (
        <div className={`mt-6 space-y-7 transition-opacity ${pending || stale ? "opacity-50" : ""}`}>
          {coaching.checks.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-ink-900">Check your draft</h4>
              <ul className="mt-3 space-y-3">
                {coaching.checks.map((c, i) => (
                  <li key={i} className="rounded-xl bg-score-2/8 px-4 py-3 text-sm">
                    <p className="font-semibold text-[#9a5413]">{ISSUE[c.issue]}</p>
                    <p className="mt-1 text-ink-700">“{c.quote}”</p>
                    <p className="mt-1 leading-relaxed text-ink-800">{c.advice}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {coaching.insights.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-ink-900">Performance insights</h4>
              <ul className="mt-3 divide-y divide-frost-100">
                {coaching.insights.map((x, i) => (
                  <li key={i} className="py-3 first:pt-0 last:pb-0">
                    <p className={`text-xs font-semibold ${KIND[x.kind].cls}`}>{KIND[x.kind].label}</p>
                    <p className="mt-0.5 text-sm font-semibold text-ink-900">{x.title}</p>
                    <p className="mt-0.5 text-sm leading-relaxed text-ink-700">{x.detail}</p>
                    <Months months={x.months} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          {coaching.improvements.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-ink-900">Areas to improve next month</h4>
              <ul className="mt-3 space-y-2">
                {coaching.improvements.map((x, i) => (
                  <li key={i} className="text-sm leading-relaxed text-ink-700">
                    <span className="font-semibold text-ink-900">{RUBRIC[x.area].label}:</span> {x.action}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <h4 className="text-sm font-semibold text-ink-900">Suggested feedback</h4>
            <p className="mt-3 whitespace-pre-line rounded-xl bg-frost-50 px-4 py-3 text-sm leading-relaxed text-ink-800">
              {coaching.suggestedFeedback}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={used || stale || pending}
                onClick={() => {
                  setReplaced(comment);
                  onUse(coaching.suggestedFeedback);
                }}
                className="rounded-xl border border-glacier-600 px-4 py-2 text-sm font-semibold text-glacier-700 transition hover:bg-glacier-500/5 focus:outline-none focus:ring-4 focus:ring-glacier-500/25 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {used ? "Added to your feedback" : "Use this draft"}
              </button>
              {used && replaced !== null && (
                <button
                  type="button"
                  onClick={() => {
                    onUse(replaced);
                    setReplaced(null);
                  }}
                  className="text-sm font-medium text-ink-600 hover:text-ink-900"
                >
                  Undo
                </button>
              )}
              <span className="text-xs text-ink-600/60">AI can be wrong. Read and edit before you submit.</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
