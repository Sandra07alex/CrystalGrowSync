import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/dal";
import { getGrowthPlans, getMyReviews, getUserNames, overall } from "@/lib/data";
import { DIMENSION_KEYS, RUBRIC, type DimensionKey } from "@/lib/rubric";
import type { Score } from "@/lib/types";
import { AppHeader } from "@/components/app-header";
import { LatestReview, ReviewTimeline } from "@/components/review-timeline";
import { ChartSlider, type Slide } from "@/components/charts/chart-slider";
import { TrendChart } from "@/components/trend-chart";
import { GrowthPlanSection } from "./growth-plan";
import { Avatar, PageHeader, ScoreBadge, SectionTitle } from "@/components/ui";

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
  const averages = Object.fromEntries(
    DIMENSION_KEYS.map((k) => [k, reviews.length ? reviews.reduce((sum, r) => sum + r[k], 0) / reviews.length : 0]),
  ) as Record<DimensionKey, number>;
  // best to weakest in the latest review; the long-run average settles ties
  const ranked = latest
    ? [...DIMENSION_KEYS].sort((a, b) => latest[b] - latest[a] || averages[b] - averages[a])
    : [];
  // one graph per slide: overall first, then each area
  const oldestFirst = [...reviews].reverse();
  const slides: Slide[] =
    latest && prev
      ? [
          {
            key: "overall",
            label: "Overall",
            content: (
              <TrendChart
                label="Overall score"
                points={oldestFirst.map((r) => ({ month: r.review_month, value: overall(r) }))}
                note="The average of your three areas each month."
              />
            ),
          },
          ...DIMENSION_KEYS.map((k) => ({
            key: k,
            label: RUBRIC[k].label,
            content: (
              <TrendChart
                label={RUBRIC[k].label}
                points={oldestFirst.map((r) => ({ month: r.review_month, value: r[k] }))}
                note={RUBRIC[k].levels[latest[k]]}
              />
            ),
          })),
        ]
      : [];

  return (
    <>
      <AppHeader user={user} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-8 sm:px-6">
        <PageHeader
          leading={<Avatar name={user.full_name} size="lg" />}
          title={user.full_name}
          subtitle={[user.job_title, user.department, managerName && `Reports to ${managerName}`].filter(Boolean).join(" · ")}
        />

        {!latest ? (
          <div className="mt-6 rounded-2xl border border-frost-200 bg-white p-10 text-center">
            <p className="text-lg font-semibold text-ink-900">No reviews yet</p>
            <p className="mt-1 text-sm text-muted">
              Your first monthly check-in will appear here once your manager submits it.
            </p>
          </div>
        ) : (
          <>
            {slides.length > 0 && <ChartSlider label="Score graphs" slides={slides} />}

            <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_340px]">
              <LatestReview review={latest} prev={prev} averages={averages} names={names} />
              <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                <AreaCard title="Strongest area" area={ranked[0]} score={latest[ranked[0]]}>
                  {RUBRIC[ranked[0]].levels[latest[ranked[0]]]}
                </AreaCard>
                <FocusCard area={ranked[ranked.length - 1]} score={latest[ranked[ranked.length - 1]]} />
              </div>
            </div>

            {growth.ready && <GrowthPlanSection plans={growth.plans} reviews={reviews} />}

            <section id="timeline" className="mt-8 scroll-mt-32 md:scroll-mt-24">
              <SectionTitle title="Earlier reviews" />
              <ReviewTimeline reviews={reviews} names={names} />
            </section>
          </>
        )}
      </main>
    </>
  );
}

function AreaCard({
  title,
  area,
  score,
  children,
}: {
  title: string;
  area: DimensionKey;
  score: Score;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-frost-200 bg-white p-5 sm:p-6">
      <h2 className="text-sm text-muted">{title}</h2>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <p className="text-lg font-semibold tracking-tight text-ink-900">{RUBRIC[area].label}</p>
        <ScoreBadge score={score} showLabel />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-ink-700">{children}</p>
    </section>
  );
}

/** The weakest area, with the rubric's wording for the next score up. */
function FocusCard({ area, score }: { area: DimensionKey; score: Score }) {
  if (score === 5) {
    return (
      <AreaCard title="Focus area" area={area} score={score}>
        You scored 5 in every area. Keep it there.
      </AreaCard>
    );
  }
  const next = (score + 1) as Score;
  return (
    <AreaCard title="Focus area" area={area} score={score}>
      <span className="font-semibold text-ink-900">What a {next} looks like:</span> {RUBRIC[area].levels[next]}
    </AreaCard>
  );
}
