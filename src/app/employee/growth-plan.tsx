import { AiTag, EvidenceItem, shortMonth, type MonthScores } from "@/components/ai/parts";
import { Icon, SCORE_STYLES, SectionTitle, bandLevel } from "@/components/ui";
import type { Evidence, GrowthPlan } from "@/lib/ai/types";
import { planProgress, type GoalProgress, type ProgressStatus } from "@/lib/growth";
import { RUBRIC } from "@/lib/rubric";
import type { Review } from "@/lib/types";
import { CreatePlanButton } from "./create-plan-button";

const STATUS: Record<ProgressStatus, { label: string; cls: string }> = {
  waiting: { label: "Waiting for next review", cls: "bg-frost-100 text-ink-600" },
  reached: { label: "Target reached", cls: "bg-score-5/10 text-good" },
  holding: { label: "No change yet", cls: "bg-ink-600/8 text-ink-600" },
  slipped: { label: "Lower than at start", cls: "bg-score-2/10 text-warn" },
};

/** Strengths, improvement areas and goals, with progress taken from later reviews. */
export function GrowthPlanSection({ plans, reviews }: { plans: GrowthPlan[]; reviews: Review[] }) {
  const plan = plans[0];
  const latestMonth = reviews[0].review_month;

  if (!plan) {
    return (
      <section id="growth-plan" className="mt-8 scroll-mt-32 md:scroll-mt-24 rounded-2xl border border-glacier-500/30 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-ink-900">Your growth plan</h2>
          <AiTag />
        </div>
        <p className="mb-5 mt-2 max-w-2xl text-sm leading-relaxed text-ink-700">
          AI reads your scores and your manager&apos;s comments, then shows your strengths, where you can improve and
          what to do next. Your next reviews show whether it is working.
        </p>
        <CreatePlanButton label="Create my growth plan" />
      </section>
    );
  }

  const outdated = plan.based_on_month < latestMonth;
  const progress = planProgress(plan, reviews);
  const history: MonthScores[] = reviews.map((r) => ({ month: r.review_month, scores: r }));

  return (
    <section id="growth-plan" className="mt-8 scroll-mt-32 md:scroll-mt-24">
      <SectionTitle
        eyebrow={`Based on reviews up to ${shortMonth(plan.based_on_month)}`}
        title="Your growth plan"
        action={<AiTag />}
      />
      <div className="rounded-2xl border border-frost-200 bg-white p-6 sm:p-8">
        {outdated && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-glacier-500/8 px-4 py-3">
            <p className="text-sm text-ink-800">
              Your {shortMonth(latestMonth)} review is in. See your progress below, then update the plan.
            </p>
            <CreatePlanButton label="Update my plan" />
          </div>
        )}

        <p className="max-w-3xl text-lg leading-relaxed text-ink-900">{plan.summary}</p>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <EvidenceList kind="strength" items={plan.strengths} history={history} />
          <EvidenceList kind="improve" items={plan.improvements} history={history} />
        </div>

        <h3 className="mt-8 font-semibold text-ink-900">Your goals</h3>
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          {progress.map((g) => (
            <Goal key={g.area} goal={g} startMonth={plan.based_on_month} />
          ))}
        </div>

        <p className="mt-8 border-t border-frost-100 pt-4 text-xs text-muted">
          Written by AI from your reviews, so it can be wrong. Scores and progress come straight from your reviews. Talk
          to your manager if something looks off.
        </p>
      </div>

      {plans.length > 1 && (
        <details className="mt-4 rounded-2xl border border-frost-200 bg-white px-6 py-4">
          <summary className="cursor-pointer text-sm font-semibold text-ink-900">
            Earlier plans ({plans.length - 1})
          </summary>
          <ul className="mt-4 divide-y divide-frost-100">
            {plans.slice(1).map((p, i) => (
              <li key={p.id} className="py-4 first:pt-0 last:pb-0">
                <p className="text-sm font-semibold text-ink-900">{shortMonth(p.based_on_month)}</p>
                {/* plans[i] is the newer plan that replaced this one */}
                {planProgress(p, reviews, plans[i].based_on_month).map((g) => (
                  <div key={g.area} className="mt-2 flex flex-wrap items-start justify-between gap-2 text-sm">
                    <p className="max-w-2xl text-ink-700">
                      <span className="font-medium text-ink-900">{RUBRIC[g.area].label}:</span> {g.goal}
                    </p>
                    <StatusChip status={g.status} />
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function StatusChip({ status }: { status: ProgressStatus }) {
  return (
    <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${STATUS[status].cls}`}>
      {STATUS[status].label}
    </span>
  );
}

function Goal({ goal: g, startMonth }: { goal: GoalProgress; startMonth: string }) {
  const latest = g.since.at(-1);
  const now = latest?.score ?? g.baseline;
  return (
    <article className="rounded-xl border border-frost-200 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted">{RUBRIC[g.area].label}</p>
        <StatusChip status={g.status} />
      </div>
      <p className="mt-1 text-lg font-semibold leading-snug text-ink-900">{g.goal}</p>

      {/* 1 to 5 track: filled to the current score, outlined up to the target */}
      <div className="mt-5 grid grid-cols-5 gap-1.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((n) => (
          <span
            key={n}
            className={`h-2.5 rounded-full ${
              n <= now
                ? SCORE_STYLES[bandLevel(now)].bar
                : n <= g.target
                  ? "border-2 border-dashed border-glacier-600 bg-white"
                  : "bg-frost-100"
            }`}
          />
        ))}
      </div>
      <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <Point label={`Start, ${shortMonth(startMonth)}`} value={g.baseline} />
        {latest && <Point label={`Now, ${shortMonth(latest.month)}`} value={latest.score} />}
        <Point label={g.baseline === 5 ? "Target, keep" : "Target"} value={g.target} />
      </dl>

      <p className="mt-5 text-sm font-semibold text-ink-900">What to do</p>
      <ol className="mt-2 space-y-2 text-sm leading-relaxed text-ink-700">
        {g.steps.map((s, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="font-semibold tabular-nums text-glacier-700">{i + 1}</span>
            <span>{s}</span>
          </li>
        ))}
      </ol>
    </article>
  );
}

function Point({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold tabular-nums text-ink-900">{value}</dd>
    </div>
  );
}

const LIST = {
  strength: { title: "Your strengths", icon: Icon.star, cls: "bg-score-5/8", text: "text-good" },
  improve: { title: "Where you can improve", icon: Icon.trendUp, cls: "bg-glacier-500/8", text: "text-glacier-700" },
} as const;

function EvidenceList({ kind, items, history }: { kind: keyof typeof LIST; items: Evidence[]; history: MonthScores[] }) {
  if (!items.length) return null;
  const l = LIST[kind];
  return (
    <div className={`rounded-xl p-5 ${l.cls}`}>
      <h3 className={`flex items-center gap-2 font-semibold ${l.text}`}>
        {l.icon}
        {l.title}
      </h3>
      <ul className="mt-4 space-y-5">
        {items.map((x, i) => (
          <li key={i}>
            <EvidenceItem item={x} history={history} />
          </li>
        ))}
      </ul>
    </div>
  );
}
