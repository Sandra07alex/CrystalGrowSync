import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { currentMonthIST, formatMonth, getTeam, overall, type TeamMember } from "@/lib/data";
import { AppHeader } from "@/components/app-header";
import { Avatar, Delta, Icon, ScoreBadge, SectionTitle, Sparkline, StatCard } from "@/components/ui";

export const metadata: Metadata = { title: "Manager · CrystalGrowSync" };

function summarize(m: TeamMember, month: string) {
  const latest = m.reviews[0] ?? null;
  const prev = m.reviews[1] ?? null;
  const reviewedThisMonth = latest?.review_month === month;
  const latestScore = latest ? overall(latest) : null;
  const delta = latest && prev ? overall(latest) - overall(prev) : null;
  const trend = [...m.reviews].slice(0, 6).reverse().map(overall);
  // "needs attention": latest below range, or dropped by half a point or more
  const attention = latestScore !== null && (latestScore < 3 || (delta !== null && delta <= -0.5));
  return { latest, latestScore, delta, trend, reviewedThisMonth, attention };
}

export default async function ManagerPage({ searchParams }: PageProps<"/manager">) {
  const user = await requireUser("manager");
  const month = currentMonthIST();
  const team = await getTeam(user.id);
  const rows = team.map((m) => ({ member: m, ...summarize(m, month) }));
  const { saved } = await searchParams;
  const savedRow = typeof saved === "string" ? rows.find((r) => r.member.id === saved) : undefined;

  const reviewed = rows.filter((r) => r.reviewedThisMonth).length;
  const scored = rows.filter((r) => r.latestScore !== null);
  const teamAvg = scored.length ? scored.reduce((a, r) => a + r.latestScore!, 0) / scored.length : null;
  const attention = rows.filter((r) => r.attention);
  const improving = rows.filter((r) => r.delta !== null && r.delta > 0).length;
  const progress = team.length ? Math.round((reviewed / team.length) * 100) : 0;

  return (
    <>
      <AppHeader user={user} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-900 text-white">
        <div className="bg-facets absolute inset-0" />
        <div className="absolute -right-20 -top-28 h-80 w-80 rounded-full bg-glacier-500/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
          <p className="eyebrow text-glacier-300">{formatMonth(month)} check-in cycle</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Good to see you, {user.full_name.split(" ")[0]}.
          </h1>
          <p className="mt-2 max-w-xl text-sm text-frost-200/80">
            {reviewed === team.length
              ? `All ${team.length} reviews for ${formatMonth(month, "short")} are in. Great work.`
              : `${team.length - reviewed} of your ${team.length} ${user.department} team members still need a review this month.`}
          </p>

          <div className="mt-6 max-w-md">
            <div className="flex items-center justify-between text-xs text-frost-200/70">
              <span>Cycle progress</span>
              <span className="tabular-nums">
                {reviewed}/{team.length} · {progress}%
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-glacier-500 to-glacier-300"
                style={{ width: `${Math.max(progress, 2)}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto -mt-16 w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">
        {/* KPI cards */}
        <div className="relative grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard eyebrow="Team size" value={team.length} hint={user.department ?? undefined} icon={Icon.users} />
          <StatCard
            eyebrow="Reviewed"
            value={
              <>
                {reviewed}
                <span className="text-lg text-ink-600/40">/{team.length}</span>
              </>
            }
            hint={`${formatMonth(month, "short")} cycle`}
            icon={Icon.check}
          />
          <StatCard
            eyebrow="Team average"
            value={teamAvg !== null ? teamAvg.toFixed(2) : "—"}
            hint={`${improving} improving vs previous review`}
            icon={Icon.gauge}
          />
          <StatCard
            accent
            eyebrow="Needs attention"
            value={attention.length}
            hint="Below 3.0 or dropped ≥ 0.5"
            icon={Icon.alert}
          />
        </div>

        {savedRow?.latest && (
          <div
            role="status"
            className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-score-5/30 bg-white px-5 py-4 shadow-sm"
          >
            <p className="text-sm text-ink-800">
              <span className="font-semibold text-[#0b8a7e]">✓ Review saved.</span>{" "}
              {savedRow.member.full_name} · {formatMonth(savedRow.latest.review_month)}
            </p>
            <ScoreBadge score={savedRow.latestScore!} showLabel />
          </div>
        )}

        {/* Attention strip */}
        {attention.length > 0 && (
          <div className="mt-8 rounded-2xl border border-score-2/30 bg-score-2/5 p-5">
            <p className="eyebrow text-[#c9721f]">Out of range</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {attention.map((r) => (
                <div
                  key={r.member.id}
                  className="flex items-center gap-3 rounded-xl border border-white bg-white px-3 py-2 shadow-sm"
                >
                  <Avatar name={r.member.full_name} size="sm" />
                  <div>
                    <p className="text-sm font-medium text-ink-900">{r.member.full_name}</p>
                    <p className="flex items-center gap-2">
                      <ScoreBadge score={r.latestScore!} />
                      <Delta value={r.delta} />
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Roster */}
        <section className="mt-10">
          <SectionTitle eyebrow="Your team" title="Monthly roster" />
          <div className="overflow-hidden rounded-2xl border border-frost-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-frost-50 text-left">
                <tr className="eyebrow text-ink-600/60">
                  <th className="px-5 py-3 font-semibold">Team member</th>
                  <th className="hidden px-5 py-3 font-semibold md:table-cell">Last review</th>
                  <th className="px-5 py-3 font-semibold">Score</th>
                  <th className="hidden px-5 py-3 font-semibold sm:table-cell">Trend</th>
                  <th className="px-5 py-3 text-right font-semibold">{formatMonth(month, "short")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-frost-100">
                {rows.map((r) => (
                  <tr key={r.member.id} className="transition hover:bg-frost-50/70">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={r.member.full_name} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink-900">{r.member.full_name}</p>
                          <p className="truncate text-xs text-ink-600/70">{r.member.job_title}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-5 py-3.5 text-ink-600/80 md:table-cell">
                      {r.latest ? formatMonth(r.latest.review_month, "short") : "Never"}
                    </td>
                    <td className="px-5 py-3.5">
                      {r.latestScore !== null ? (
                        <div className="flex items-center gap-2">
                          <ScoreBadge score={r.latestScore} />
                          <Delta value={r.delta} />
                        </div>
                      ) : (
                        <span className="text-ink-600/40">—</span>
                      )}
                    </td>
                    <td className="hidden px-5 py-3.5 sm:table-cell">
                      <Sparkline values={r.trend} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-3">
                        {r.reviewedThisMonth ? (
                          <span className="hidden items-center gap-1 rounded-full bg-score-5/10 px-2.5 py-1 text-xs font-semibold text-[#0b8a7e] md:inline-flex">
                            ✓ Reviewed
                          </span>
                        ) : (
                          <span className="hidden items-center gap-1 rounded-full bg-glacier-500/10 px-2.5 py-1 text-xs font-semibold text-glacier-700 md:inline-flex">
                            <span className="h-1.5 w-1.5 rounded-full bg-glacier-500" /> Due
                          </span>
                        )}
                        <Link
                          href={`/manager/review/${r.member.id}`}
                          className={
                            r.reviewedThisMonth
                              ? "rounded-lg border border-frost-300 px-3 py-1.5 text-xs font-semibold text-ink-700 transition hover:bg-frost-50"
                              : "rounded-lg bg-ink-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-ink-800"
                          }
                        >
                          {r.reviewedThisMonth ? "View" : "Review"}
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
