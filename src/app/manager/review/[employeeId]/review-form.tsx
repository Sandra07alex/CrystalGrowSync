"use client";

import Link from "next/link";
import { startTransition, useActionState, useState, type FormEvent } from "react";
import { submitReview, type ReviewFormState } from "@/app/actions/reviews";
import { COMMENT_MAX, COMMENT_MIN, DIMENSION_KEYS, PLACEHOLDER, RUBRIC, type DimensionKey } from "@/lib/rubric";
import { ScoreBadge, band } from "@/components/ui";
import type { MonthScores } from "@/components/ai/parts";
import { ReviewCoach } from "./review-coach";

export interface MonthOption {
  value: string;
  label: string;
  disabled: boolean;
  note?: string;
}

export function ReviewForm({
  employeeId,
  firstName,
  months,
  lastScores,
  history,
}: {
  employeeId: string;
  firstName: string;
  months: MonthOption[];
  lastScores: Partial<Record<DimensionKey, number>> | null;
  /** Past scores, oldest first, so the coach can show them next to this month. */
  history: MonthScores[];
}) {
  const action = submitReview.bind(null, employeeId);
  const [state, formAction, pending] = useActionState<ReviewFormState, FormData>(action, {});

  const firstOpen = months.find((m) => !m.disabled)?.value ?? "";
  const [month, setMonth] = useState(state.values?.review_month || firstOpen);
  const [scores, setScores] = useState<Partial<Record<DimensionKey, number>>>(() =>
    Object.fromEntries(DIMENSION_KEYS.map((k) => [k, state.values?.[k]]).filter(([, v]) => v)),
  );
  const [comment, setComment] = useState(state.values?.comment ?? "");

  const picked = DIMENSION_KEYS.map((k) => scores[k]).filter(Boolean) as number[];
  const overall = picked.length === 3 ? picked.reduce((a, b) => a + b, 0) / 3 : null;
  const len = comment.trim().length;
  const hasPlaceholder = PLACEHOLDER.test(comment);
  const commentOk = len >= COMMENT_MIN && len <= COMMENT_MAX && !hasPlaceholder;
  // Server errors stay visible only until the manager fixes that field.
  const serverFe = state.fieldErrors ?? {};
  const fe: typeof serverFe = {
    review_month: month === state.values?.review_month ? serverFe.review_month : undefined,
    comment: commentOk ? undefined : serverFe.comment,
    ...Object.fromEntries(DIMENSION_KEYS.map((k) => [k, scores[k] ? undefined : serverFe[k]])),
  };
  const hasOpenFieldErrors = Object.values(fe).some(Boolean);
  const formError = state.fieldErrors ? (hasOpenFieldErrors ? state.error : undefined) : state.error;

  // React 19 resets a form's DOM inputs after an action submitted through the
  // `action` prop, which wipes the selections if the server returns an error.
  // React state is the source of truth, so submit from state ourselves:
  // no automatic reset, and nothing is lost on a validation error.
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    fd.set("review_month", month);
    for (const k of DIMENSION_KEYS) fd.set(k, String(scores[k] ?? ""));
    fd.set("comment", comment);
    startTransition(() => formAction(fd));
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-6">
        {/* Month */}
        <fieldset className="rounded-2xl border border-frost-200 bg-white p-6">
          <legend className="sr-only">Review month</legend>
          <p className="eyebrow text-glacier-600">Step 1</p>
          <h3 className="mt-1 font-semibold text-ink-900">Review period</h3>
          <div className="mt-4 flex flex-wrap gap-3">
            {months.map((m) => (
              <label
                key={m.value}
                className={`relative flex min-w-44 flex-1 cursor-pointer flex-col rounded-xl border px-4 py-3 transition ${
                  m.disabled
                    ? "cursor-not-allowed border-frost-200 bg-frost-50 opacity-60"
                    : month === m.value
                      ? "border-glacier-500 bg-glacier-500/5 ring-4 ring-glacier-500/10"
                      : "border-frost-300 hover:border-glacier-500/50"
                }`}
              >
                <input
                  type="radio"
                  name="ui_review_month"
                  value={m.value}
                  disabled={m.disabled}
                  checked={month === m.value}
                  onChange={() => setMonth(m.value)}
                  className="sr-only"
                />
                <span className="text-sm font-semibold text-ink-900">{m.label}</span>
                {m.note && <span className="mt-0.5 text-xs text-ink-600/70">{m.note}</span>}
              </label>
            ))}
          </div>
          {fe.review_month && <p className="mt-2 text-sm text-score-1">{fe.review_month}</p>}
        </fieldset>

        {/* Scores */}
        <div className="rounded-2xl border border-frost-200 bg-white p-6">
          <p className="eyebrow text-glacier-600">Step 2</p>
          <h3 className="mt-1 font-semibold text-ink-900">Score each area</h3>

          <div className="mt-5 divide-y divide-frost-100">
            {DIMENSION_KEYS.map((k) => {
              const r = RUBRIC[k];
              const val = scores[k];
              const last = lastScores?.[k];
              return (
                <fieldset key={k} className="py-5 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <legend className="text-sm font-semibold text-ink-900">{r.label}</legend>
                    {last !== undefined && (
                      <span className="text-xs text-ink-600/60">
                        Last review: <span className="font-semibold text-ink-700">{last}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-600/70">{r.help}</p>

                  <div className="mt-3 grid grid-cols-5 gap-2" role="radiogroup" aria-label={r.label}>
                    {([1, 2, 3, 4, 5] as const).map((n) => {
                      const active = val === n;
                      return (
                        <label
                          key={n}
                          title={r.levels[n]}
                          className={`flex cursor-pointer flex-col items-center rounded-xl border py-2.5 text-center transition ${
                            active
                              ? `${band(n).chip} border-transparent ring-2`
                              : "border-frost-300 text-ink-700 hover:border-glacier-500/50 hover:bg-frost-50"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`ui_${k}`}
                            value={n}
                            checked={active}
                            onChange={() => setScores((s) => ({ ...s, [k]: n }))}
                            className="sr-only"
                          />
                          <span className="text-lg font-semibold tabular-nums">{n}</span>
                          <span className="hidden text-[10px] font-medium uppercase tracking-wide opacity-80 sm:block">
                            {band(n).label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <p className={`mt-2 min-h-5 text-sm ${val ? "text-ink-800" : "text-ink-600/50"}`}>
                    {val ? r.levels[val as 1 | 2 | 3 | 4 | 5] : "Select a score to see what it means."}
                  </p>
                  {fe[k] && <p className="text-sm text-score-1">{fe[k]}</p>}
                </fieldset>
              );
            })}
          </div>
        </div>

        {/* Comment */}
        <div className="rounded-2xl border border-frost-200 bg-white p-6">
          <p className="eyebrow text-glacier-600">Step 3</p>
          <label htmlFor="comment" className="mt-1 block font-semibold text-ink-900">
            Written feedback for {firstName}
          </label>
          <p className="text-xs text-ink-600/70">
            Be specific: what went well, what to improve, and one concrete next step.
          </p>
          <textarea
            id="comment"
            rows={6}
            maxLength={COMMENT_MAX}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={`e.g. ${firstName} closed every ticket on time this month and the handover notes were excellent. Next month, focus on…`}
            className="mt-3 block w-full resize-y rounded-xl border border-frost-300 px-3.5 py-3 text-sm leading-relaxed text-ink-900 placeholder:text-ink-600/40 focus:border-glacier-500 focus:outline-none focus:ring-4 focus:ring-glacier-500/15"
          />
          <div className="mt-1.5 flex justify-between text-xs">
            <span className="text-score-1">
              {hasPlaceholder ? "Replace the [add …] placeholders with real details, or delete them." : fe.comment}
            </span>
            <span className={len < COMMENT_MIN ? "text-ink-600/50" : "text-[#0b8a7e]"}>
              {len < COMMENT_MIN ? `${COMMENT_MIN - len} more characters needed` : `${len} characters`}
            </span>
          </div>
        </div>

        <ReviewCoach
          employeeId={employeeId}
          firstName={firstName}
          month={month}
          scores={scores}
          comment={comment}
          history={history}
          onUse={setComment}
        />
      </div>

      {/* Summary sidebar */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="overflow-hidden rounded-2xl border border-ink-800 bg-ink-900 text-white">
          <div className="bg-facets p-6">
            <p className="eyebrow text-glacier-300">Overall preview</p>
            <p className="mt-2 text-5xl font-semibold tabular-nums tracking-tight">
              {overall !== null ? overall.toFixed(2) : "—"}
            </p>
            <p className="mt-1 text-sm text-frost-200/70">
              {overall !== null ? band(overall).label : "Score all three areas"}
            </p>
          </div>
          <dl className="space-y-2.5 border-t border-white/10 p-6 text-sm">
            {DIMENSION_KEYS.map((k) => (
              <div key={k} className="flex items-center justify-between">
                <dt className="text-frost-200/80">{RUBRIC[k].label}</dt>
                <dd>{scores[k] ? <ScoreBadge score={scores[k]!} /> : <span className="text-frost-300/40">—</span>}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between pt-1">
              <dt className="text-frost-200/80">Feedback</dt>
              <dd className={commentOk ? "text-glacier-300" : "text-frost-300/40"}>
                {commentOk ? "✓ Ready" : "—"}
              </dd>
            </div>
          </dl>
        </div>

        {formError && (
          <p role="alert" className="mt-4 rounded-xl bg-score-1/10 px-4 py-3 text-sm text-score-1">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={pending || !month}
          className="mt-4 w-full rounded-xl bg-glacier-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-glacier-700 focus:outline-none focus:ring-4 focus:ring-glacier-500/25 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Submitting…" : "Submit review"}
        </button>
        <p className="mt-2 text-center text-xs text-ink-600/60">
          Reviews are final once submitted and visible to {firstName}.
        </p>
        <Link
          href="/manager"
          className="mt-3 block text-center text-sm font-medium text-ink-600 hover:text-ink-900"
        >
          Cancel
        </Link>
      </aside>
    </form>
  );
}
