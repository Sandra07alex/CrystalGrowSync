import type { CommentCheck, Evidence, PlanContent, PlanGoal, ReviewCoaching, ReviewInsight } from "@/lib/ai/types";
import { COMMENT_MAX, DIMENSION_KEYS, type DimensionKey } from "@/lib/rubric";

// The JSON schema asks the model for a shape; these functions enforce it.
// Anything unsupported (a month with no review, a quote that is not in the
// comment, an unknown area) is dropped instead of shown.

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const list = (v: unknown): Obj[] => (Array.isArray(v) ? v.map(obj) : []);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const isArea = (v: unknown): v is DimensionKey => DIMENSION_KEYS.includes(v as DimensionKey);
const oneOf = <T extends string>(v: unknown, allowed: readonly T[]) => allowed.find((a) => a === v);

/** Accepts "2026-11" or "2026-11-01". */
function knownMonths(v: unknown, known: Set<string>): string[] {
  if (!Array.isArray(v)) return [];
  const months = v.filter((m) => typeof m === "string").map((m) => `${m.slice(0, 7)}-01`);
  return [...new Set(months)].filter((m) => known.has(m)).sort();
}

function evidence(v: Obj, known: Set<string>): Evidence | null {
  const e: Evidence = {
    title: str(v.title, 120),
    detail: str(v.detail, 400),
    months: knownMonths(v.months, known),
    ...(isArea(v.area) && { area: v.area }),
  };
  return e.title && e.detail && e.months.length ? e : null;
}

const keep = <T,>(items: (T | null)[], max: number) => items.filter((x): x is T => x !== null).slice(0, max);

export function parseCoaching(json: unknown, known: Set<string>, draft: string): ReviewCoaching | null {
  const o = obj(json);
  const haystack = draft.toLowerCase();

  const insights = keep<ReviewInsight>(
    list(o.insights).map((v) => {
      const e = evidence(v, known);
      const kind = oneOf(v.kind, ["strength", "concern", "trend"] as const);
      return e && kind ? { ...e, kind } : null;
    }),
    4,
  );
  const checks = keep<CommentCheck>(
    list(o.checks).map((v) => {
      const issue = oneOf(v.issue, ["mismatch", "vague", "tone"] as const);
      const quote = str(v.quote, 300);
      const advice = str(v.advice, 400);
      return issue && advice && quote && haystack.includes(quote.toLowerCase()) ? { issue, quote, advice } : null;
    }),
    4,
  );
  const improvements = keep(
    list(o.improvements).map((v) => {
      const action = str(v.action, 400);
      return isArea(v.area) && action ? { area: v.area, action } : null;
    }),
    3,
  );
  const suggestedFeedback = str(o.suggested_feedback, COMMENT_MAX);
  return suggestedFeedback ? { insights, checks, improvements, suggestedFeedback } : null;
}

export function parsePlan(json: unknown, known: Set<string>): PlanContent | null {
  const o = obj(json);
  const seen = new Set<DimensionKey>();
  const goals = keep<PlanGoal>(
    list(o.goals).map((v) => {
      const goal = str(v.goal, 300);
      const steps = (Array.isArray(v.steps) ? v.steps : []).map((s) => str(s, 300)).filter(Boolean).slice(0, 3);
      if (!isArea(v.area) || seen.has(v.area) || !goal || !steps.length) return null;
      seen.add(v.area);
      return { area: v.area, goal, steps };
    }),
    2,
  );
  const summary = str(o.summary, 600);
  if (!summary || !goals.length) return null;
  return {
    summary,
    strengths: keep(list(o.strengths).map((v) => evidence(v, known)), 3),
    improvements: keep(list(o.improvements).map((v) => evidence(v, known)), 3),
    goals,
  };
}
