import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/dal";
import { currentMonthIST, formatDate, formatMonth, getTeam, overall, type TeamMember } from "@/lib/data";
import { DIMENSION_KEYS } from "@/lib/rubric";
import type { Review } from "@/lib/types";
import { AppHeader } from "@/components/app-header";
import { Avatar, Icon, ScoreBadge } from "@/components/ui";
import { Gauge } from "@/components/charts/gauge";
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
  const attention = latestScore !== null && (latestScore < 3 || (delta !== null && delta <= -0.5));
  return {
    latest,
    latestScore,
    prevScore,
    delta,
    attention,
    reviewedThisMonth: latest?.review_month === month,
    trend: m.reviews.slice(0, 6).reverse().map(overall),
  };
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

function monthlyTrend(team: TeamMember[]): TrendPoint[] {
  const all = team.flatMap((m) => m.reviews);
  const months = [...new Set(all.map((r) => r.review_month))].sort().slice(-6);
  return months.map((month) => {
    const rs = all.filter((r) => r.review_month === month);
    return {
      label: formatMonth(month, "short").split(" ")[0],
      fullLabel: formatMonth(month),
      reviewed: rs.length,
      teamSize: team.length,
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
    <section id={id} className={`scroll-mt-24 rounded-3xl border border-frost-200 bg-white ${className}`}>
      <header className="flex items-center justify-between gap-3 px-6 pt-6">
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
  const distribution = [1, 2, 3, 4, 5].map((b) => scored.filter((r) => Math.round(r.latestScore!) === b).length);
  const inRangeNow = scored.length ? scored.filter((r) => r.latestScore! >= 3).length / scored.length : 0;
  const withPrev = rows.filter((r) => r.prevScore !== null);
  const inRangePrev = withPrev.length ? withPrev.filter((r) => r.prevScore! >= 3).length / withPrev.length : null;
  const inRangeDelta = inRangePrev !== null ? (inRangeNow - inRangePrev) * 100 : null;
  const attention = rows.filter((r) => r.attention);
  const trend = monthlyTrend(team);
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
        {/* Title row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-frost-200 bg-white text-glacier-600 shadow-sm [&_svg]:h-6 [&_svg]:w-6">
              {Icon.users}
            </span>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-ink-900">{user.department} team</h1>
              <p className="mt-0.5 text-sm text-ink-600/70">
                {formatMonth(month)} cycle · {reviewed} of {team.length} reviewed
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <a
              href="#team"
              className="flex items-center gap-2 rounded-xl border border-frost-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-800 shadow-sm transition hover:bg-frost-50"
            >
              {Icon.users} View team
            </a>
            {nextUp ? (
              <Link
                href={`/manager/review/${nextUp.member.id}`}
                className="flex items-center gap-2 rounded-xl bg-glacier-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-glacier-600/30 transition hover:bg-glacier-700"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                </svg>
                Review next: {nextUp.member.full_name.split(" ")[0]}
              </Link>
            ) : (
              <span className="flex items-center gap-2 rounded-xl bg-score-5/10 px-4 py-2.5 text-sm font-semibold text-[#0b8a7e]">
                ✓ Cycle complete
              </span>
            )}
          </div>
        </div>

        {savedRow?.latest && (
          <div
            role="status"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-score-5/30 bg-white px-5 py-4 shadow-sm"
          >
            <p className="text-sm text-ink-800">
              <span className="font-semibold text-[#0b8a7e]">✓ Review saved.</span> {savedRow.member.full_name} ·{" "}
              {formatMonth(savedRow.latest.review_month)}
            </p>
            <ScoreBadge score={savedRow.latestScore!} showLabel />
          </div>
        )}

        {/* Chart cards */}
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr_1.6fr]">
          <Card icon={Icon.users} title="Team scores">
            <div className="px-6 pt-5">
              <div className="flex items-baseline gap-2">
                <p className="text-4xl font-semibold tracking-tight text-ink-900 tabular-nums">{team.length}</p>
                <p className="text-sm">
                  <span className="font-semibold text-glacier-600">{due} due</span>{" "}
                  <span className="text-ink-600/60">this cycle</span>
                </p>
              </div>
              <p className="mt-1 text-sm text-ink-600/60">People by latest overall score</p>
            </div>
            <div className="px-4 pb-5 pt-3">
              <ScoreDistribution counts={distribution} />
            </div>
          </Card>

          <Card icon={Icon.gauge} title="In range">
            <div className="px-6 pb-6 pt-4 text-center">
              <div className="mx-auto max-w-[260px]">
                <Gauge value={inRangeNow} label="Team in range" />
              </div>
              <p className="mt-2 text-4xl font-semibold tracking-tight text-ink-900 tabular-nums">
                {(inRangeNow * 100).toFixed(0)}%
              </p>
              <p className="mt-1 text-sm text-ink-700">of the team scores 3.0 or higher</p>
              <p className="mt-1 text-sm text-ink-600/60">
                {inRangeDelta === null ? (
                  "First review cycle"
                ) : (
                  <>
                    <span className={inRangeDelta >= 0 ? "font-semibold text-[#0b8a7e]" : "font-semibold text-[#c9721f]"}>
                      {inRangeDelta >= 0 ? "+" : ""}
                      {inRangeDelta.toFixed(0)} pts
                    </span>{" "}
                    vs. previous reviews
                  </>
                )}
              </p>
            </div>
          </Card>

          <Card icon={Icon.trendUp} title="Team average">
            <div className="px-6 pb-6 pt-4">
              <TeamTrend points={trend} />
              <a
                href="#team"
                className="mt-4 block rounded-xl border border-frost-200 py-2.5 text-center text-sm font-semibold text-ink-800 transition hover:bg-frost-50"
              >
                View details
              </a>
            </div>
          </Card>
        </div>

        {/* Attention strip */}
        {attention.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-score-2/30 bg-score-2/5 px-5 py-4">
            <span className="flex items-center gap-2 text-sm font-semibold text-[#c9721f]">
              {Icon.alert} {attention.length} need attention
            </span>
            {attention.map((r) => (
              <Link
                key={r.member.id}
                href={`/manager/review/${r.member.id}`}
                className="flex items-center gap-2 rounded-full border border-white bg-white py-1 pl-1 pr-3 text-sm shadow-sm transition hover:border-score-2/40"
              >
                <Avatar name={r.member.full_name} size="sm" />
                <span className="font-medium text-ink-900">{r.member.full_name}</span>
                <ScoreBadge score={r.latestScore!} />
              </Link>
            ))}
          </div>
        )}

        {/* Activity + team */}
        <div className="mt-6 grid gap-6 xl:grid-cols-[380px_1fr]">
          <Card id="activity" icon={Icon.calendar} title="Recent activity" className="self-start">
            <div className="mt-5 border-t border-frost-200">
              <div className="grid grid-cols-[1fr_auto_auto] gap-4 bg-frost-50/70 px-6 py-3 text-xs font-semibold text-ink-600/80">
                <span>Employee</span>
                <span>Score</span>
                <span className="w-20 text-right">Submitted</span>
              </div>
              <ul className="divide-y divide-frost-100">
                {recent.map((r) => (
                  <li key={r.id} className="grid grid-cols-[1fr_auto_auto] items-center gap-4 px-6 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={r.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink-900">{r.name}</p>
                        <p className="text-xs text-ink-600/60">{formatMonth(r.review_month, "short")} review</p>
                      </div>
                    </div>
                    <ScoreBadge score={overall(r)} />
                    <span className="w-20 text-right text-xs text-ink-600/70">{formatDate(r.created_at)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card id="team" icon={Icon.users} title="Team">
            <div className="mt-5">
              <TeamTable rows={tableRows} monthLabel={formatMonth(month, "short")} />
            </div>
          </Card>
        </div>
      </main>
    </>
  );
}
