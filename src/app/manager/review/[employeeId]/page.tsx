import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { formatMonth, getTeamMember, getUserNames, overall, reviewableMonths } from "@/lib/data";
import { DIMENSION_KEYS, RUBRIC } from "@/lib/rubric";
import { AppHeader } from "@/components/app-header";
import { ChartSlider } from "@/components/charts/chart-slider";
import { scoreSlides } from "@/components/charts/score-slides";
import { ReviewTimeline } from "@/components/review-timeline";
import { Avatar, PageHeader, ScoreBadge, SectionTitle } from "@/components/ui";
import { ReviewForm, type MonthOption } from "./review-form";

export const metadata: Metadata = { title: "Review · CrystalGrowSync" };

// Server Actions on this page call the AI, which can need two attempts.
export const maxDuration = 60;

export default async function ReviewPage({ params }: PageProps<"/manager/review/[employeeId]">) {
  const manager = await requireUser("manager");
  const { employeeId } = await params;
  const member = await getTeamMember(manager.id, employeeId);
  if (!member) notFound();

  const [current, previous] = reviewableMonths();
  const byMonth = new Map(member.reviews.map((r) => [r.review_month, r]));
  const months: MonthOption[] = [current, previous].map((m, i) => ({
    value: m,
    label: formatMonth(m),
    disabled: byMonth.has(m),
    note: byMonth.has(m) ? "Already reviewed" : i === 0 ? "Current cycle" : "Late review",
  }));
  const allDone = months.every((m) => m.disabled);
  const currentReview = byMonth.get(current) ?? null;
  const last = member.reviews[0] ?? null;
  const firstName = member.full_name.split(" ")[0];
  const slides = scoreSlides(member.reviews, { name: firstName, compact: true });
  // earlier reviews may have been written by a previous manager
  const names = await getUserNames(member.reviews.map((r) => r.manager_id));

  return (
    <>
      <AppHeader user={manager} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-6 sm:px-6">
        <Link href="/manager" className="mb-3 inline-block py-1 text-sm text-muted hover:text-ink-900">
          ← Back to roster
        </Link>
        <PageHeader
          leading={<Avatar name={member.full_name} size="lg" />}
          title={member.full_name}
          subtitle={[member.job_title, member.department].filter(Boolean).join(" · ")}
        />

        {slides.length > 0 && <ChartSlider label="Score graphs" slides={slides} compact />}

        <div className="mt-6">
          {currentReview && (
            <div className="mb-8 rounded-2xl border border-score-5/30 bg-score-5/5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-semibold text-ink-900">
                  ✓ {formatMonth(current)} review submitted
                </p>
                <ScoreBadge score={overall(currentReview)} showLabel />
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-ink-700">
                {DIMENSION_KEYS.map((k) => (
                  <span key={k}>
                    {RUBRIC[k].label}: <strong>{currentReview[k]}</strong>
                  </span>
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-800">“{currentReview.comment}”</p>
            </div>
          )}

          {allDone ? (
            <div className="rounded-2xl border border-frost-200 bg-white p-8 text-center">
              <p className="font-semibold text-ink-900">Nothing left to review for {firstName}.</p>
              <p className="mt-1 text-sm text-ink-600/70">
                {formatMonth(current, "short")} and {formatMonth(previous, "short")} are both done. The next
                cycle opens on the 1st.
              </p>
              <Link
                href="/manager"
                className="mt-5 inline-block rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-800"
              >
                Back to roster
              </Link>
            </div>
          ) : (
            <ReviewForm
              employeeId={member.id}
              firstName={firstName}
              months={months}
              lastScores={
                last
                  ? { output_quality: last.output_quality, attendance: last.attendance, teamwork: last.teamwork }
                  : null
              }
              history={[...member.reviews].reverse().map((r) => ({
                month: r.review_month,
                scores: { output_quality: r.output_quality, attendance: r.attendance, teamwork: r.teamwork },
              }))}
            />
          )}
        </div>

        {member.reviews.length > 0 && (
          <section className="mt-8">
            <SectionTitle title="Review history" />
            <ReviewTimeline reviews={member.reviews} names={names} />
          </section>
        )}
      </main>
    </>
  );
}
