import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/dal";
import { formatMonth, getTeamMember, overall, reviewableMonths } from "@/lib/data";
import { DIMENSION_KEYS, RUBRIC } from "@/lib/rubric";
import { AppHeader } from "@/components/app-header";
import { Avatar, ScoreBadge, SectionTitle, Sparkline } from "@/components/ui";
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
  const recent = member.reviews.slice(0, 4);

  return (
    <>
      <AppHeader user={manager} />

      <section className="relative overflow-hidden bg-ink-900 text-white">
        <div className="bg-facets absolute inset-0" />
        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-6 sm:px-6">
          <Link href="/manager" className="text-sm text-frost-200/70 hover:text-white">
            ← Back to roster
          </Link>
          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <Avatar name={member.full_name} size="lg" />
              <div>
                <p className="eyebrow text-glacier-300">{allDone ? "Review history" : "Monthly review"}</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight">{member.full_name}</h1>
                <p className="mt-1 text-sm text-frost-200/80">
                  {member.job_title} · {member.department}
                </p>
              </div>
            </div>
            {member.reviews.length > 1 && (
              <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                <p className="eyebrow !text-[10px] text-frost-300/70">Overall trend</p>
                <Sparkline values={[...member.reviews].reverse().map(overall)} className="mt-1 h-10 w-40" />
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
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

        {recent.length > 0 && (
          <section className="mt-12">
            <SectionTitle eyebrow="For consistency" title="Recent reviews" />
            <div className="grid gap-4 sm:grid-cols-2">
              {recent.map((r) => (
                <article key={r.id} className="rounded-2xl border border-frost-200 bg-white p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-ink-900">{formatMonth(r.review_month)}</p>
                    <ScoreBadge score={overall(r)} />
                  </div>
                  <p className="mt-2 text-xs text-ink-600/70">
                    {DIMENSION_KEYS.map((k) => `${RUBRIC[k].label} ${r[k]}`).join(" · ")}
                  </p>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-700">{r.comment}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}
