import type { Metadata } from "next";
import { requireUser } from "@/lib/dal";
import { formatMonth, getGrowthPlans, getMyReviews, getUserNames, overall } from "@/lib/data";
import { SCORE_DIMENSIONS } from "@/lib/types";
import { AppHeader } from "@/components/app-header";
import { ReviewTimeline } from "@/components/review-timeline";
import { TrendChart } from "@/components/trend-chart";
import { GrowthPlanSection } from "./growth-plan";
import {
  Avatar,
  Icon,
  ScoreBadge,
  ScoreMeter,
  SectionTitle,
  Sparkline,
  StatCard,
  band,
} from "@/components/ui";

export const metadata: Metadata = { title: "My growth · CrystalGrowSync" };

// Server Actions on this page call the AI, which can need two attempts.
export const maxDuration = 60;

export default async function EmployeePage() {
  const user = await requireUser("employee");
  const reviews = await getMyReviews(user.id);
  const growth = await getGrowthPlans(user.id, reviews);
  // names of everyone who wrote a review, plus the current manager
  const names = await getUserNames([...reviews.map((r) => r.manager_id), user.manager_id ?? ""]);
  const managerName = user.manager_id ? (names.get(user.manager_id) ?? null) : null;

  const latest = reviews[0] ?? null;
  const prev = reviews[1] ?? null;
  const latestScore = latest ? overall(latest) : null;
  const delta = latest && prev ? overall(latest) - overall(prev) : null;
  const trend = [...reviews].reverse().map(overall);

  const dimAvg = SCORE_DIMENSIONS.map((d) => ({
    ...d,
    avg: reviews.length ? reviews.reduce((a, r) => a + r[d.key], 0) / reviews.length : 0,
    latest: latest ? latest[d.key] : null,
  }));
  const strongest = reviews.length ? [...dimAvg].sort((a, b) => b.avg - a.avg)[0] : null;

  return (
    <>
      <AppHeader user={user} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-900 text-white">
        <div className="bg-facets absolute inset-0" />
        <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-glacier-500/20 blur-3xl" />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 pb-24 pt-10 sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div className="flex items-center gap-4">
            <Avatar name={user.full_name} size="lg" />
            <div>
              <p className="eyebrow text-glacier-300">My growth</p>
              <h1 className="mt-1 text-3xl font-bold tracking-tight">{user.full_name}</h1>
              <p className="mt-1 text-sm text-frost-200/80">
                {user.job_title} · {user.department}
                {managerName ? ` · Reports to ${managerName}` : ""}
              </p>
            </div>
          </div>
          {trend.length > 1 && (
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
              <p className="eyebrow !text-[10px] text-frost-300/70">Overall trend</p>
              <Sparkline values={trend} className="mt-1 h-10 w-40" />
            </div>
          )}
        </div>
      </section>

      <main className="mx-auto -mt-16 w-full max-w-7xl flex-1 px-4 pb-16 sm:px-6">
        {reviews.length === 0 ? (
          <div className="relative rounded-2xl border border-frost-200 bg-white p-10 text-center">
            <p className="text-lg font-semibold text-ink-900">No reviews yet</p>
            <p className="mt-1 text-sm text-ink-600/70">
              Your first monthly check-in will appear here once your manager submits it.
            </p>
          </div>
        ) : (
          <>
            {/* KPI cards */}
            <div className="relative grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard
                accent
                eyebrow="Latest overall"
                value={latestScore!.toFixed(2)}
                hint={`${band(latestScore!).label} · ${formatMonth(latest!.review_month, "short")}`}
                icon={Icon.gauge}
              />
              <StatCard
                eyebrow="Change"
                value={
                  delta === null ? (
                    "—"
                  ) : (
                    <span className={delta > 0 ? "text-[#0b8a7e]" : delta < 0 ? "text-[#c9721f]" : ""}>
                      {delta > 0 ? "+" : ""}
                      {delta.toFixed(2)}
                    </span>
                  )
                }
                hint={prev ? `vs ${formatMonth(prev.review_month, "short")}` : "First review"}
                icon={Icon.trendUp}
              />
              <StatCard
                eyebrow="Strongest area"
                value={<span className="text-xl">{strongest!.label}</span>}
                hint={`Avg ${strongest!.avg.toFixed(2)} across all reviews`}
                icon={Icon.star}
              />
              <StatCard
                eyebrow="Check-ins"
                value={reviews.length}
                hint={`Since ${formatMonth(reviews[reviews.length - 1].review_month, "short")}`}
                icon={Icon.calendar}
              />
            </div>

            {growth.ready && <GrowthPlanSection plans={growth.plans} reviews={reviews} />}

            <div className="mt-10 grid gap-8 lg:grid-cols-[340px_1fr]">
              {/* Left rail: breakdown + chart */}
              <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
                <section>
                  <SectionTitle eyebrow={formatMonth(latest!.review_month)} title="Score breakdown" />
                  <div className="space-y-5 rounded-2xl border border-frost-200 bg-white p-6">
                    {dimAvg.map((d) => (
                      <div key={d.key}>
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-ink-900">{d.label}</p>
                          <ScoreBadge score={d.latest!} showLabel />
                        </div>
                        <div className="mt-2">
                          <ScoreMeter score={d.latest!} />
                        </div>
                        <p className="mt-1.5 text-xs text-ink-600/60">
                          Your average: {d.avg.toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section>
                  <SectionTitle eyebrow="Month by month" title="Score trend" />
                  <div className="rounded-2xl border border-frost-200 bg-white p-5">
                    <TrendChart reviews={[...reviews].reverse()} />
                  </div>
                </section>
              </aside>

              {/* Timeline */}
              <section id="timeline" className="scroll-mt-24">
                <SectionTitle
                  eyebrow="Scores and manager feedback"
                  title="Review timeline"
                  action={
                    <span className="text-xs text-ink-600/60">
                      {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
                    </span>
                  }
                />
                <ReviewTimeline reviews={reviews} names={names} />
              </section>
            </div>
          </>
        )}
      </main>
    </>
  );
}
