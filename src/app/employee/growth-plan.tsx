import { AiTag, Months, shortMonth } from "@/components/ai/parts";
import { SectionTitle } from "@/components/ui";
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

        <p className="max-w-3xl leading-relaxed text-ink-800">{plan.summary}</p>

        <h3 className="mt-8 font-semibold text-ink-900">Goals and progress</h3>
        <div className="mt-4 grid gap-5 lg:grid-cols-2">
          {progress.map((g) => (
            <Goal key={g.area} goal={g} startMonth={plan.based_on_month} />
          ))}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <EvidenceList title="Your strengths" items={plan.strengths} />
          <EvidenceList title="Where you can improve" items={plan.improvements} />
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
  const points = [{ month: startMonth, score: g.baseline as number }, ...g.since];
  return (
    <article className="rounded-xl bg-frost-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-glacier-700">{RUBRIC[g.area].label}</p>
        <StatusChip status={g.status} />
      </div>
      <p className="mt-2 font-medium leading-snug text-ink-900">{g.goal}</p>

      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {points.map((p, i) => (
          <div key={p.month}>
            <dt className="text-xs text-muted">{i === 0 ? `Start, ${shortMonth(p.month)}` : shortMonth(p.month)}</dt>
            <dd className="text-xl font-semibold tabular-nums text-ink-900">{p.score}</dd>
          </div>
        ))}
        <div>
          <dt className="text-xs text-muted">{g.baseline === 5 ? "Target, keep" : "Target"}</dt>
          <dd className="text-xl font-semibold tabular-nums text-glacier-700">{g.target}</dd>
        </div>
      </dl>

      <ol className="mt-4 list-decimal space-y-1.5 pl-4 text-sm leading-relaxed text-ink-700 marker:text-muted">
        {g.steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
    </article>
  );
}

function EvidenceList({ title, items }: { title: string; items: Evidence[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="font-semibold text-ink-900">{title}</h3>
      <ul className="mt-3 divide-y divide-frost-100">
        {items.map((x, i) => (
          <li key={i} className="py-3 first:pt-0 last:pb-0">
            <p className="text-sm font-semibold text-ink-900">{x.title}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-ink-700">{x.detail}</p>
            <Months months={x.months} />
          </li>
        ))}
      </ul>
    </div>
  );
}
