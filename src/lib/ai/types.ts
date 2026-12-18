import type { DimensionKey } from "@/lib/rubric";

/** A claim about someone's performance, tied to the months that support it. */
export interface Evidence {
  title: string;
  detail: string;
  /** "YYYY-MM-01", always months that really have a review. */
  months: string[];
  /** The score this is about, if it is about one. Missing on older saved plans. */
  area?: DimensionKey;
}

export interface ReviewInsight extends Evidence {
  kind: "strength" | "concern" | "trend";
}

export interface CommentCheck {
  issue: "mismatch" | "vague" | "tone";
  /** Exact words from the manager's draft. */
  quote: string;
  advice: string;
}

export interface ReviewCoaching {
  insights: ReviewInsight[];
  checks: CommentCheck[];
  improvements: { area: DimensionKey; action: string }[];
  suggestedFeedback: string;
}

export interface PlanGoal {
  area: DimensionKey;
  goal: string;
  steps: string[];
}

export interface PlanContent {
  summary: string;
  strengths: Evidence[];
  improvements: Evidence[];
  goals: PlanGoal[];
}

export interface GrowthPlan extends PlanContent {
  id: string;
  based_on_month: string;
  created_at: string;
}
