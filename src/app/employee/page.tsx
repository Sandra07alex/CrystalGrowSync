import type { Metadata } from "next";
import { requireUser } from "@/lib/dal";
import { formatMonth, getMyReviews, getUserName, overall } from "@/lib/data";
import { SCORE_DIMENSIONS } from "@/lib/types";
import { AppHeader } from "@/components/app-header";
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

export default async function EmployeePage() {
  const user = await requireUser("employee");
  const [reviews, managerName] = await Promise.all([getMyReviews(user.id), getUserName(user.manager_id)]);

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
        <div className="relative mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-24 pt-10 sm:flex-row sm:items-end sm:justify-between sm:px-6">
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

      <main className="mx-auto -mt-16 w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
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

            <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
              {/* Dimension breakdown */}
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

              {/* Latest feedback */}
              <section>
                <SectionTitle eyebrow="From your manager" title="Latest feedback" />
                <figure className="relative h-[calc(100%-3.25rem)] overflow-hidden rounded-2xl border border-frost-200 bg-white p-6">
                  <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-glacier-400 to-glacier-700" />
                  <blockquote className="text-[15px] leading-relaxed text-ink-800">
                    “{latest!.comment}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-frost-100 pt-4">
                    {managerName && <Avatar name={managerName} size="sm" />}
                    <div>
                      <p className="text-sm font-medium text-ink-900">{managerName ?? "Your manager"}</p>
                      <p className="text-xs text-ink-600/60">
                        {formatMonth(latest!.review_month)} review
                      </p>
                    </div>
                  </figcaption>
                </figure>
              </section>
            </div>

            <p className="mt-8 text-xs text-ink-600/50">
              Full month-by-month timeline arrives in Phase 5.
            </p>
          </>
        )}
      </main>
    </>
  );
}
