"use client";

import { useState, useTransition, type ReactNode } from "react";
import { coachReview } from "@/app/actions/ai";
import { AiTag, EvidenceItem, Spinner, shortMonth, type MonthScores } from "@/components/ai/parts";
import { Icon, SCORE_STYLES, ScoreBadge, bandLevel } from "@/components/ui";
import type { CommentCheck, ReviewCoaching } from "@/lib/ai/types";
import { DIMENSION_KEYS, PLACEHOLDER, RUBRIC, type DimensionKey } from "@/lib/rubric";

const KIND = {
  concern: { label: "Needs attention", icon: Icon.alert, cls: "bg-score-2/12 text-warn" },
  trend: { label: "Pattern", icon: Icon.trendUp, cls: "bg-glacier-500/10 text-glacier-700" },
  strength: { label: "Strength", icon: Icon.star, cls: "bg-score-5/12 text-good" },
} as const;

/** Problems first, so the manager sees them before the good news. */
const KIND_ORDER = Object.keys(KIND);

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
  history,
  onUse,
}: {
  employeeId: string;
  firstName: string;
  month: string;
  scores: Partial<Record<DimensionKey, number>>;
  comment: string;
  history: MonthScores[];
  onUse: (text: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ coaching: ReviewCoaching; basis: string; draft: string } | null>(null);
  // The manager's own words from before "Use this draft", so it can be undone.
  const [replaced, setReplaced] = useState<string | null>(null);

  const ready = Boolean(month) && DIMENSION_KEYS.every((k) => scores[k]);
  const basis = JSON.stringify([month, DIMENSION_KEYS.map((k) => scores[k])]);
  const stale = result !== null && result.basis !== basis;
  const coaching = result?.coaching;
  const used = coaching !== undefined && comment === coaching.suggestedFeedback;

  // This month counts as evidence too, so it sits next to the earlier reviews.
  const timeline: MonthScores[] = ready
    ? [...history.filter((h) => h.month < month), { month, scores: scores as Record<DimensionKey, number> }]
    : [];

  function analyse() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await coachReview(employeeId, { month, scores, comment });
        if (res.ok) {
          setResult({ coaching: res.coaching, basis, draft: comment.trim() });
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
        {!ready && !coaching && <p className="mt-3 text-xs text-muted">Score all three areas to start.</p>}
        {error && <p className="mt-4 rounded-xl bg-score-1/10 px-4 py-3 text-sm text-bad">{error}</p>}
        {stale && !pending && (
          <p className="mt-4 rounded-xl bg-score-2/10 px-4 py-3 text-sm text-warn">
            The month or scores changed after this analysis. Analyse again to refresh it.
          </p>
        )}
        {pending && <p className="mt-4 text-sm text-muted">Reading {firstName}&apos;s reviews. This usually takes a few seconds.</p>}
      </div>

      {coaching && (
        <div className={`mt-6 space-y-8 ${pending || stale ? "opacity-50" : ""}`}>
          {!stale && (
            <div className="grid gap-3 sm:grid-cols-3">
              {DIMENSION_KEYS.map((k) => (
                <AreaGlance key={k} area={k} timeline={timeline} />
              ))}
            </div>
          )}

          <Block title="Your feedback">
            <div className={`grid gap-3 ${result.draft ? "md:grid-cols-2" : ""}`}>
              {result.draft && <DraftNotes draft={result.draft} checks={coaching.checks} />}
              <div className="flex flex-col rounded-xl border border-glacier-500/30 bg-glacier-500/5 p-5">
                <p className="text-sm font-semibold text-glacier-700">Suggested version</p>
                <p className="mb-5 mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-800">
                  <WithPlaceholders text={coaching.suggestedFeedback} />
                </p>
                <div className="mt-auto flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={used || stale || pending}
                    onClick={() => {
                      setReplaced(comment);
                      onUse(coaching.suggestedFeedback);
                    }}
                    className="rounded-xl bg-glacier-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink-700 focus:outline-none focus:ring-4 focus:ring-glacier-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {used ? "Added to your feedback" : "Use this version"}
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
                </div>
              </div>
            </div>
          </Block>

          {coaching.insights.length > 0 && (
            <Block title="What stands out">
              <ul className="grid gap-3 md:grid-cols-2">
                {[...coaching.insights]
                  .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind))
                  .map((x, i) => (
                    <li key={i} className="rounded-xl border border-frost-200 p-5 md:last:odd:col-span-2">
                      <p
                        className={`mb-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold [&_svg]:h-3.5 [&_svg]:w-3.5 ${KIND[x.kind].cls}`}
                      >
                        {KIND[x.kind].icon}
                        {KIND[x.kind].label}
                      </p>
                      <EvidenceItem item={x} history={timeline} />
                    </li>
                  ))}
              </ul>
            </Block>
          )}

          {coaching.improvements.length > 0 && (
            <Block title="Focus for next month">
              <dl className="divide-y divide-frost-200 rounded-xl bg-frost-50 px-5">
                {coaching.improvements.map((x, i) => (
                  <div key={i} className="grid gap-1 py-4 text-sm sm:grid-cols-[130px_1fr] sm:gap-4">
                    <dt className="font-semibold text-ink-900">{RUBRIC[x.area].label}</dt>
                    <dd className="leading-relaxed text-ink-700">{x.action}</dd>
                  </div>
                ))}
              </dl>
            </Block>
          )}

          <p className="text-xs text-muted">
            Scores come from your reviews. The rest is written by AI and can be wrong, so read it before you submit.
          </p>
        </div>
      )}
    </section>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="mb-3 font-semibold text-ink-900">{title}</h4>
      {children}
    </div>
  );
}

/** One area's scores as small columns, this month last. Our numbers, not the AI's. */
function AreaGlance({ area, timeline }: { area: DimensionKey; timeline: MonthScores[] }) {
  const recent = timeline.slice(-5);
  const now = recent[recent.length - 1].scores[area];
  const before = recent[recent.length - 2]?.scores[area];
  const change = before === undefined ? null : now - before;
  return (
    <div className="rounded-xl bg-frost-50 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink-900">{RUBRIC[area].label}</p>
        <ScoreBadge score={now} />
      </div>
      <p className={`mt-0.5 text-xs ${!change ? "text-muted" : change > 0 ? "text-good" : "text-warn"}`}>
        {change === null
          ? "First review"
          : change === 0
            ? "Same as last review"
            : `${change > 0 ? "Up" : "Down"} ${Math.abs(change)} since last review`}
      </p>
      <ol className="mt-3 flex items-end gap-1.5">
        {recent.map((t) => {
          const v = t.scores[area];
          return (
            <li key={t.month} className="flex-1 text-center text-[11px] text-muted">
              <span className="sr-only">
                {shortMonth(t.month)}: {v} out of 5
              </span>
              <span aria-hidden>
                <span className="flex h-10 items-end">
                  <span
                    className={`block w-full rounded-sm ${SCORE_STYLES[bandLevel(v)].bar}`}
                    style={{ height: `${v * 20}%` }}
                  />
                </span>
                <span className="mt-1 block">{shortMonth(t.month).slice(0, 3)}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The manager's draft with each flagged phrase marked and numbered. */
function DraftNotes({ draft, checks }: { draft: string; checks: CommentCheck[] }) {
  const lower = draft.toLowerCase();
  const marks = checks
    .map((c, i) => ({ n: i + 1, start: lower.indexOf(c.quote.toLowerCase()), length: c.quote.length }))
    .filter((m) => m.start >= 0)
    .sort((a, b) => a.start - b.start);

  const parts: ReactNode[] = [];
  let at = 0;
  for (const m of marks) {
    if (m.start < at) continue; // overlaps a phrase that is already marked
    parts.push(
      draft.slice(at, m.start),
      <mark key={m.n} className="rounded bg-score-2/20 px-0.5 text-ink-900">
        {draft.slice(m.start, m.start + m.length)}
        <sup className="ml-0.5 font-semibold text-warn">{m.n}</sup>
      </mark>,
    );
    at = m.start + m.length;
  }
  parts.push(draft.slice(at));

  return (
    <div className="rounded-xl border border-frost-200 p-5">
      <p className="text-sm font-semibold text-ink-900">Your draft</p>
      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-800">{parts}</p>
      {checks.length === 0 ? (
        <p className="mt-4 text-sm text-good">No wording problems found.</p>
      ) : (
        <ol className="mt-4 space-y-3 border-t border-frost-200 pt-4 text-sm">
          {checks.map((c, i) => (
            <li key={i} className="flex gap-2.5">
              <span className="font-semibold tabular-nums text-warn">{i + 1}</span>
              <div>
                <p className="font-semibold text-warn">{ISSUE[c.issue]}</p>
                <p className="mt-0.5 leading-relaxed text-ink-700">{c.advice}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Makes every "[add …]" easy to spot: the review cannot be submitted with one. */
function WithPlaceholders({ text }: { text: string }) {
  return text.split(new RegExp(`(${PLACEHOLDER.source})`, "gi")).map((part, i) =>
    PLACEHOLDER.test(part) ? (
      <mark key={i} className="rounded bg-score-2/20 px-1 text-ink-900">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
