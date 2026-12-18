import { SCORE_STYLES, bandLevel } from "@/components/ui";
import type { Evidence } from "@/lib/ai/types";
import { RUBRIC, type DimensionKey } from "@/lib/rubric";

/** Shared bits for AI-written content, so it is always marked as AI. */

export function AiTag({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
        dark ? "bg-white/10 text-glacier-300 ring-white/15" : "bg-glacier-500/10 text-glacier-700 ring-glacier-500/25"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden>
        <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
      </svg>
      AI
    </span>
  );
}

export interface MonthScores {
  month: string;
  scores: Record<DimensionKey, number>;
}

/**
 * The months behind a claim. When it is about one area, each month shows the
 * real score (from the database, not the AI), so people can check the claim.
 */
export function EvidenceMonths({ item, history }: { item: Evidence; history: MonthScores[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Based on these reviews">
      {item.months.map((m) => {
        const score = item.area && history.find((h) => h.month === m)?.scores[item.area];
        return (
          <li key={m} className="inline-flex overflow-hidden rounded-md text-xs ring-1 ring-inset ring-frost-200">
            <span className="px-2 py-0.5 text-muted">{shortMonth(m)}</span>
            {score && (
              <span className={`px-2 py-0.5 font-semibold tabular-nums ${SCORE_STYLES[bandLevel(score)].chip}`}>{score}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function EvidenceItem({ item, history }: { item: Evidence; history: MonthScores[] }) {
  return (
    <>
      {item.area && <p className="text-xs text-muted">{RUBRIC[item.area].label}</p>}
      <p className="font-semibold leading-snug text-ink-900">{item.title}</p>
      <p className="mb-3 mt-1 text-sm leading-relaxed text-ink-700">{item.detail}</p>
      <EvidenceMonths item={item} history={history} />
    </>
  );
}

/** "2026-11-01" -> "Nov 2026" */
export function shortMonth(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
    />
  );
}
