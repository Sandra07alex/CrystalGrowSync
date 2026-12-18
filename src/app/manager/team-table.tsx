"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Avatar, Delta, ScoreBadge, Sparkline } from "@/components/ui";

export interface TeamRow {
  id: string;
  name: string;
  title: string;
  lastReview: string; // "Nov 2026" or "Never"
  score: number | null;
  delta: number | null;
  trend: number[];
  reviewed: boolean;
  attention: boolean;
}

type Filter = "all" | "due" | "reviewed" | "attention";
type SortKey = "name" | "score" | "delta";

function SortIcon({ active, dir }: { active: boolean; dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 12 16" className={`h-3.5 w-3 ${active ? "text-glacier-600" : "text-ink-600/40"}`} fill="currentColor" aria-hidden>
      <path d="M6 1 10 6H2z" opacity={active && dir === -1 ? 0.35 : 1} />
      <path d="M6 15 2 10h8z" opacity={active && dir === 1 ? 0.35 : 1} />
    </svg>
  );
}

export function TeamTable({ rows, monthLabel }: { rows: TeamRow[]; monthLabel: string }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "name", dir: 1 });

  const counts = {
    all: rows.length,
    due: rows.filter((r) => !r.reviewed).length,
    reviewed: rows.filter((r) => r.reviewed).length,
    attention: rows.filter((r) => r.attention).length,
  };

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = rows.filter(
      (r) =>
        (filter === "all" ||
          (filter === "due" && !r.reviewed) ||
          (filter === "reviewed" && r.reviewed) ||
          (filter === "attention" && r.attention)) &&
        (!term || r.name.toLowerCase().includes(term) || r.title.toLowerCase().includes(term)),
    );
    const val = (r: TeamRow) => (sort.key === "name" ? r.name : sort.key === "score" ? (r.score ?? -1) : (r.delta ?? -99));
    return [...list].sort((a, b) => {
      const va = val(a), vb = val(b);
      return (typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
    });
  }, [rows, q, filter, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === "name" ? 1 : -1 }));

  const th = "px-5 py-3 text-left text-xs font-semibold text-ink-600/80";
  const TABS: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "due", label: "Due" },
    { key: "reviewed", label: "Reviewed" },
    { key: "attention", label: "Needs attention" },
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-frost-200 px-5 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setFilter(t.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === t.key ? "bg-ink-900 text-white" : "bg-frost-50 text-ink-600 hover:bg-frost-100"
              }`}
            >
              {t.label}
              <span className={`ml-1.5 tabular-nums ${filter === t.key ? "text-glacier-300" : "text-ink-600/50"}`}>{counts[t.key]}</span>
            </button>
          ))}
        </div>
        <label className="relative block sm:w-64">
          <span className="sr-only">Search team</span>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-600/50" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search team member"
            className="w-full rounded-xl border border-frost-200 bg-white py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-600/40 focus:border-glacier-500 focus:outline-none focus:ring-4 focus:ring-glacier-500/15"
          />
        </label>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-frost-50/70">
            <tr>
              <th className={th}>
                <button type="button" onClick={() => toggleSort("name")} className="flex items-center gap-1.5">
                  Team member <SortIcon active={sort.key === "name"} dir={sort.dir} />
                </button>
              </th>
              <th className={`${th} whitespace-nowrap`}>Last review</th>
              <th className={th}>
                <button type="button" onClick={() => toggleSort("score")} className="flex items-center gap-1.5">
                  Score <SortIcon active={sort.key === "score"} dir={sort.dir} />
                </button>
              </th>
              <th className={th}>
                <button type="button" onClick={() => toggleSort("delta")} className="flex items-center gap-1.5">
                  Change <SortIcon active={sort.key === "delta"} dir={sort.dir} />
                </button>
              </th>
              <th className={th}>Trend</th>
              <th className={th}>{monthLabel}</th>
              <th className={`${th} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-frost-100">
            {shown.map((r) => (
              <tr key={r.id} className="transition hover:bg-frost-50/60">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <Avatar name={r.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink-900">{r.name}</p>
                      <p className="truncate text-xs text-ink-600/70">{r.title}</p>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-ink-600/80">{r.lastReview}</td>
                <td className="px-5 py-3.5">{r.score !== null ? <ScoreBadge score={r.score} /> : <span className="text-ink-600/40">—</span>}</td>
                <td className="px-5 py-3.5">
                  <Delta value={r.delta} />
                </td>
                <td className="px-5 py-3.5">
                  <Sparkline values={r.trend} className="h-7 w-20" />
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex flex-wrap gap-1.5">
                    {r.reviewed ? (
                      <span className="rounded-full bg-score-5/10 px-2.5 py-1 text-xs font-semibold text-[#0b8a7e] ring-1 ring-inset ring-score-5/25">Reviewed</span>
                    ) : (
                      <span className="rounded-full bg-glacier-500/10 px-2.5 py-1 text-xs font-semibold text-glacier-700 ring-1 ring-inset ring-glacier-500/25">Due</span>
                    )}
                    {r.attention && (
                      <span className="rounded-full bg-score-2/10 px-2.5 py-1 text-xs font-semibold text-[#c9721f] ring-1 ring-inset ring-score-2/30">Attention</span>
                    )}
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex justify-end gap-2">
                    <Link
                      href={`/manager/review/${r.id}`}
                      title={r.reviewed ? `View ${r.name}'s reviews` : `Review ${r.name}`}
                      aria-label={r.reviewed ? `View ${r.name}` : `Review ${r.name}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                        r.reviewed
                          ? "border-frost-200 text-ink-600 hover:bg-frost-50"
                          : "border-glacier-600 bg-glacier-600 text-white hover:bg-glacier-700"
                      }`}
                    >
                      {r.reviewed ? (
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                          <path d="M12 20h9" />
                          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
                        </svg>
                      )}
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-sm text-ink-600/60">
                  No team members match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
