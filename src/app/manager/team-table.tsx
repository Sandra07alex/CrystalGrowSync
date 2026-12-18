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
type SortKey = "due" | "name" | "score" | "delta";

function SortIcon({ active, dir }: { active: boolean; dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 12 16" className={`h-3.5 w-3 ${active ? "text-glacier-600" : "text-muted"}`} fill="currentColor" aria-hidden>
      <path d="M6 1 10 6H2z" opacity={active && dir === -1 ? 0.35 : 1} />
      <path d="M6 15 2 10h8z" opacity={active && dir === 1 ? 0.35 : 1} />
    </svg>
  );
}

const defaultDir = (key: SortKey): 1 | -1 => (key === "name" || key === "due" ? 1 : -1);

function StatusTags({ row }: { row: TeamRow }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {row.reviewed ? (
        <span className="rounded-md bg-score-5/10 px-2 py-0.5 text-xs font-semibold text-good">Reviewed</span>
      ) : (
        <span className="rounded-md bg-glacier-500/10 px-2 py-0.5 text-xs font-semibold text-glacier-700">Due</span>
      )}
      {row.attention && <span className="rounded-md bg-score-2/10 px-2 py-0.5 text-xs font-semibold text-warn">Attention</span>}
    </div>
  );
}

function RowAction({ row }: { row: TeamRow }) {
  return (
    <Link
      href={`/manager/review/${row.id}`}
      aria-label={`${row.reviewed ? "View" : "Review"} ${row.name}`}
      className={`inline-flex min-h-10 min-w-20 items-center justify-center rounded-xl border px-4 text-sm font-semibold transition ${
        row.reviewed
          ? "border-frost-300 bg-white text-ink-800 hover:bg-frost-50"
          : "border-glacier-700 bg-glacier-700 text-white hover:border-ink-700 hover:bg-ink-700"
      }`}
    >
      {row.reviewed ? "View" : "Review"}
    </Link>
  );
}

export function TeamTable({ rows, monthLabel }: { rows: TeamRow[]; monthLabel: string }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "due", dir: 1 });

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
    // "due": people still to review first, those needing attention at the top
    const due = (r: TeamRow) => (r.reviewed ? 2 : 0) + (r.attention ? 0 : 1);
    const val = (r: TeamRow) => (sort.key === "due" ? due(r) : sort.key === "name" ? r.name : sort.key === "score" ? (r.score ?? -1) : (r.delta ?? -99));
    return [...list].sort((a, b) => {
      const va = val(a), vb = val(b);
      return (typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
    });
  }, [rows, q, filter, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: defaultDir(key) }));

  const ariaSort = (key: SortKey) => (sort.key !== key ? "none" : sort.dir === 1 ? "ascending" : "descending");

  const th = "px-5 py-3 text-left text-xs font-semibold text-muted";
  const TABS: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "due", label: "Due" },
    { key: "reviewed", label: "Reviewed" },
    { key: "attention", label: "Needs attention" },
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-frost-200 px-5 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={filter === t.key}
              onClick={() => setFilter(t.key)}
              className={`min-h-10 rounded-lg px-3 text-xs font-semibold transition ${
                filter === t.key ? "bg-ink-900 text-white" : "bg-frost-50 text-ink-600 hover:bg-frost-100"
              }`}
            >
              {t.label}
              <span className={`ml-1.5 tabular-nums ${filter === t.key ? "text-glacier-300" : "text-muted"}`}>{counts[t.key]}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="flex items-center gap-2 text-sm text-muted">
            Sort
            <select
              value={sort.key}
              onChange={(e) => {
                const key = e.target.value as SortKey;
                setSort({ key, dir: defaultDir(key) });
              }}
              className="min-h-10 flex-1 rounded-xl border border-frost-200 bg-white px-3 text-sm font-medium text-ink-900 focus:border-glacier-500 focus:outline-none focus:ring-4 focus:ring-glacier-500/15"
            >
              <option value="due">Due first</option>
              <option value="name">Name</option>
              <option value="score">Score</option>
              <option value="delta">Change</option>
            </select>
          </label>
          <label className="relative block sm:w-56">
            <span className="sr-only">Search team</span>
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search team member"
              className="w-full rounded-xl border border-frost-200 bg-white min-h-10 pl-9 pr-3 text-sm text-ink-900 placeholder:text-muted focus:border-glacier-500 focus:outline-none focus:ring-4 focus:ring-glacier-500/15"
            />
          </label>
        </div>
      </div>

      {shown.length === 0 && <p className="px-5 py-10 text-center text-sm text-muted">No team members match this filter.</p>}

      {/* Phones: one card per person */}
      <ul className="divide-y divide-frost-100 md:hidden">
        {shown.map((r) => (
          <li key={r.id} className="px-5 py-4">
            <div className="flex items-center gap-3">
              <Avatar name={r.name} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-ink-900">{r.name}</p>
                <p className="truncate text-xs text-muted">{r.title}</p>
              </div>
              <RowAction row={r} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 pl-11">
              {r.score !== null && <ScoreBadge score={r.score} />}
              {r.delta !== null && <Delta value={r.delta} />}
              <span className="text-xs text-muted">{r.score === null ? "No reviews yet" : r.lastReview}</span>
              <StatusTags row={r} />
            </div>
          </li>
        ))}
      </ul>

      <div className={`overflow-x-auto ${shown.length ? "hidden md:block" : "hidden"}`}>
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-frost-50/70">
            <tr>
              <th className={th} aria-sort={ariaSort("name")}>
                <button type="button" onClick={() => toggleSort("name")} className="flex items-center gap-1.5">
                  Team member <SortIcon active={sort.key === "name"} dir={sort.dir} />
                </button>
              </th>
              <th className={`${th} whitespace-nowrap`}>Last review</th>
              <th className={th} aria-sort={ariaSort("score")}>
                <button type="button" onClick={() => toggleSort("score")} className="flex items-center gap-1.5">
                  Score <SortIcon active={sort.key === "score"} dir={sort.dir} />
                </button>
              </th>
              <th className={th} aria-sort={ariaSort("delta")}>
                <button type="button" onClick={() => toggleSort("delta")} className="flex items-center gap-1.5">
                  Change <SortIcon active={sort.key === "delta"} dir={sort.dir} />
                </button>
              </th>
              <th className={th}>Trend</th>
              <th className={th}>{monthLabel}</th>
              <th className={`${th} text-right`}>Action</th>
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
                      <p className="truncate text-xs text-muted">{r.title}</p>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-muted">{r.lastReview}</td>
                <td className="px-5 py-3.5">{r.score !== null ? <ScoreBadge score={r.score} /> : <span className="text-muted">—</span>}</td>
                <td className="px-5 py-3.5">
                  <Delta value={r.delta} />
                </td>
                <td className="px-5 py-3.5">
                  <Sparkline values={r.trend} className="h-7 w-20" />
                </td>
                <td className="px-5 py-3.5">
                  <StatusTags row={r} />
                </td>
                <td className="px-5 py-3.5 text-right">
                  <RowAction row={r} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
