import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/dal";
import { currentMonthIST, formatDate, formatMonth, getTeam, overall, type TeamMember } from "@/lib/data";
import { DIMENSION_KEYS } from "@/lib/rubric";
import type { Review } from "@/lib/types";
import { AppHeader } from "@/components/app-header";
import { Avatar, Icon, PageHeader, ScoreBadge, bandLevel } from "@/components/ui";
import { ChartSlider } from "@/components/charts/chart-slider";
import { ScoreDistribution } from "@/components/charts/score-distribution";
import { TeamTrend, type TrendPoint } from "@/components/charts/team-trend";
import { TeamTable, type TeamRow } from "./team-table";

export const metadata: Metadata = { title: "Manager · CrystalGrowSync" };

/* ---------- helpers ---------- */

function summarize(m: TeamMember, month: string) {
  const latest = m.reviews[0] ?? null;
  const prev = m.reviews[1] ?? null;
  const latestScore = latest ? overall(latest) : null;
  const prevScore = prev ? overall(prev) : null;
  const delta = latestScore !== null && prevScore !== null ? latestScore - prevScore : null;
  const reasons = [
    latestScore !== null && latestScore < 3 ? "Below 3.0" : null,
    delta !== null && delta <= -0.5 ? `Down ${Math.abs(delta).toFixed(2)}` : null,
  ].filter((x) => x !== null);
  return {
    latest,
    latestScore,
    prevScore,
    delta,
    attention: reasons.length > 0,
    reasons,
    reviewedThisMonth: latest?.review_month === month,
    trend: m.reviews.slice(0, 6).reverse().map(overall),
  };
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

function monthlyTrend(team: TeamMember[], currentMonth: string): TrendPoint[] {
  const all = team.flatMap((m) => m.reviews);
  const months = [...new Set(all.map((r) => r.review_month))].sort().slice(-6);
  return months.map((month) => {
    const rs = all.filter((r) => r.review_month === month);
    return {
      label: formatMonth(month, "short").split(" ")[0],
      fullLabel: formatMonth(month),
      reviewed: rs.length,
      teamSize: team.length,
      partial: month === currentMonth && rs.length < team.length,
      overall: avg(rs.map(overall)),
      ...(Object.fromEntries(DIMENSION_KEYS.map((k) => [k, avg(rs.map((r) => r[k]))])) as Record<
        (typeof DIMENSION_KEYS)[number],
        number
      >),
    };
  });
}

function Card({
  icon,
  title,
  action,
  children,
  className = "",
  id,
}: {
  icon: ReactNode;
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`min-w-0 scroll-mt-32 rounded-2xl md:scroll-mt-24 border border-frost-200 bg-white ${className}`}>
      <header className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-frost-200 text-glacier-600 [&_svg]:h-[18px] [&_svg]:w-[18px]">
            {icon}
          </span>
          <h2 className="text-base font-semibold text-ink-900">{title}</h2>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

/* ---------- page ---------- */

export default async function ManagerPage({ searchParams }: PageProps<"/manager">) {
  const user = await requireUser("manager");
  const month = currentMonthIST();
  const team = await getTeam(user.id);
  const rows = team.map((m) => ({ member: m, ...summarize(m, month) }));
  const { saved } = await searchParams;
  const savedRow = typeof saved === "string" ? rows.find((r) => r.member.id === saved) : undefined;

  // KPIs
  const reviewed = rows.filter((r) => r.reviewedThisMonth).length;
  const due = team.length - reviewed;
  const scored = rows.filter((r) => r.latestScore !== null);
  const distribution = [1, 2, 3, 4, 5].map((b) => scored.filter((r) => bandLevel(r.latestScore!) === b).length);
  const inRangeNow = scored.length ? scored.filter((r) => r.latestScore! >= 3).length / scored.length : 0;
  const withPrev = rows.filter((r) => r.prevScore !== null);
  const inRangePrev = withPrev.length ? withPrev.filter((r) => r.prevScore! >= 3).length / withPrev.length : null;
  const inRangeDelta = inRangePrev !== null ? (inRangeNow - inRangePrev) * 100 : null;
  const attention = rows.filter((r) => r.attention);
  const trend = monthlyTrend(team, month);
  const nextUp = [...rows].filter((r) => !r.reviewedThisMonth).sort((a, b) => Number(b.attention) - Number(a.attention))[0];

  const recent: (Review & { name: string })[] = team
    .flatMap((m) => m.reviews.map((r) => ({ ...r, name: m.full_name })))
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 6);

  const tableRows: TeamRow[] = rows.map((r) => ({
    id: r.member.id,
    name: r.member.full_name,
    title: r.member.job_title ?? "",
    lastReview: r.latest ? formatMonth(r.latest.review_month, "short") : "Never",
    score: r.latestScore,
    delta: r.delta,
    trend: r.trend,
    reviewed: r.reviewedThisMonth,
    attention: r.attention,
  }));

  return (
    <>
      <AppHeader user={user} active={0} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <PageHeader
          leading={
            <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-frost-200 bg-white text-glacier-700 sm:flex [&_svg]:h-6 [&_svg]:w-6">
              {Icon.users}
            </span>
          }
          title={`${user.department} team`}
          subtitle={`${formatMonth(month)} cycle`}
          action={
            nextUp && (
              <Link
                href={`/manager/review/${nextUp.member.id}`}
                className="flex min-h-11 items-center justify-center rounded-xl bg-glacier-700 px-5 text-sm font-semibold text-white transition hover:bg-ink-700"
              >
                Review next: {nextUp.member.full_name.split(" ")[0]}
              </Link>
            )
          }
        />

        {savedRow?.latest && (
          <div
            role="status"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-score-5/30 bg-white px-5 py-4 shadow-sm"
          >
            <p className="text-sm text-ink-800">
              <span className="font-semibold text-good">✓ Review saved.</span> {savedRow.member.full_name} ·{" "}
              {formatMonth(savedRow.latest.review_month)}
            </p>
            <ScoreBadge score={savedRow.latestScore!} showLabel />
          </div>
        )}

        {/* Graphs first, one full-width slide each */}
        {scored.length > 0 && (
          <ChartSlider
            label="Team graphs"
            slides={[
              { key: "average", label: "Team average", content: <TeamTrend points={trend} /> },
              {
                key: "spread",
                label: "Score spread",
                content: (
                  <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-center lg:gap-10">
                    <div>
                      <h2 className="font-semibold text-ink-900">Score spread</h2>
                      <p className="mt-2 text-4xl font-semibold tracking-tight tabular-nums text-ink-900">
                        {(inRangeNow * 100).toFixed(0)}%
                      </p>
                      <p className="mt-1 text-sm text-ink-700">of the team scores 3.0 or higher</p>
                      <p className="mt-1 text-sm text-muted">
                        {inRangeDelta === null ? (
                          "First review cycle"
                        ) : (
                          <>
                            <span className={`font-semibold ${inRangeDelta > 0 ? "text-good" : inRangeDelta < 0 ? "text-warn" : ""}`}>
                              {inRangeDelta > 0 ? "+" : ""}
                              {inRangeDelta.toFixed(0)} pts
                            </span>{" "}
                            vs. each person&apos;s previous review
                          </>
                        )}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <ScoreDistribution counts={distribution} />
                      <p className="mt-5 text-xs text-muted">People by their latest overall score.</p>
                    </div>
                  </div>
                ),
              },
            ]}
          />
        )}

        {/* This cycle: what is left to do, and who needs it most */}
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <section className="min-w-0 rounded-2xl border border-frost-200 bg-white p-5 sm:p-6">
            <h2 className="font-semibold text-ink-900">Cycle progress</h2>
            <p className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-semibold tracking-tight tabular-nums text-ink-900">
                {reviewed} of {team.length}
              </span>
              <span className="text-sm text-muted">reviewed</span>
            </p>
            <div aria-hidden className="mt-4 h-2.5 overflow-hidden rounded-full bg-frost-100">
              <div
                className="h-full rounded-full bg-glacier-600"
                style={{ width: `${team.length ? (reviewed / team.length) * 100 : 0}%` }}
              />
            </div>
            <p className="mt-3 text-sm text-muted">
              {team.length === 0
                ? "No one reports to you yet."
                : due > 0
                  ? `${due} ${due === 1 ? "review" : "reviews"} still to write for ${formatMonth(month)}.`
                  : `Every ${formatMonth(month)} review is done.`}
            </p>
          </section>

          <section className="min-w-0 rounded-2xl border border-frost-200 bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 font-semibold text-ink-900">
              Needs attention
              {attention.length > 0 && (
                <span className="rounded-md bg-score-2/10 px-2 py-0.5 text-xs font-semibold tabular-nums text-warn">
                  {attention.length}
                </span>
              )}
            </h2>
            {attention.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No one is below 3.0 or down by 0.5 or more.</p>
            ) : (
              <ul className="mt-2 divide-y divide-frost-100">
                {attention.map((r) => (
                  <li key={r.member.id}>
                    <Link
                      href={`/manager/review/${r.member.id}`}
                      className="-mx-2 flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-frost-50"
                    >
                      <Avatar name={r.member.full_name} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink-900">{r.member.full_name}</span>
                        <span className="block text-xs text-warn">{r.reasons.join(" · ")}</span>
                      </span>
                      <ScoreBadge score={r.latestScore!} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <Card id="team" icon={Icon.users} title="Team" className="mt-6 overflow-hidden">
          <div className="mt-5">
            <TeamTable rows={tableRows} monthLabel={formatMonth(month, "short")} />
          </div>
        </Card>

        <Card id="activity" icon={Icon.calendar} title="Recent activity" className="mt-6 overflow-hidden">
          {recent.length === 0 ? (
            <p className="px-5 pb-6 pt-4 text-sm text-muted sm:px-6">Submitted reviews will appear here.</p>
          ) : (
            <ul className="mt-5 divide-y divide-frost-100 border-t border-frost-200">
              {recent.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                  <Avatar name={r.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">{r.name}</p>
                    <p className="text-xs text-muted">{formatMonth(r.review_month, "short")} review</p>
                  </div>
                  <ScoreBadge score={overall(r)} />
                  <span className="w-20 text-right text-xs text-muted">{formatDate(r.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </main>
    </>
  );
}
