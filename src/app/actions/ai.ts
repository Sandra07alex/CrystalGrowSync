"use server";

import { revalidatePath } from "next/cache";
import { parseCoaching, parsePlan } from "@/lib/ai/parse";
import { pseudonymise } from "@/lib/ai/privacy";
import { COACH_SCHEMA, COACH_SYSTEM, PLAN_SCHEMA, PLAN_SYSTEM, coachInput, planInput } from "@/lib/ai/prompts";
import { AiError, aiErrorMessage, generateJson } from "@/lib/ai/provider";
import type { ReviewCoaching } from "@/lib/ai/types";
import { requireUser } from "@/lib/dal";
import { getAllNames, getGrowthPlans, getMyReviews, getTeamMember, reviewableMonths } from "@/lib/data";
import { planProgress } from "@/lib/growth";
import { COMMENT_MAX, DIMENSION_KEYS, type DimensionKey } from "@/lib/rubric";
import { supabase } from "@/lib/supabase";

export type CoachResult = { ok: true; coaching: ReviewCoaching } | { ok: false; error: string };

/**
 * Manager: compare this month's scores and draft with earlier reviews.
 * Advice only. Nothing is saved, and the manager still submits the review.
 */
export async function coachReview(
  employeeId: string,
  input: { month: string; scores: Partial<Record<DimensionKey, number>>; comment: string },
): Promise<CoachResult> {
  const manager = await requireUser("manager");

  // Arguments come from the browser, so their types are not guaranteed.
  const month = String(input?.month ?? "");
  const comment = String(input?.comment ?? "").trim().slice(0, COMMENT_MAX);
  const scores = Object.fromEntries(DIMENSION_KEYS.map((k) => [k, Number(input?.scores?.[k])])) as Record<
    DimensionKey,
    number
  >;
  if (!reviewableMonths().includes(month)) return { ok: false, error: "Pick a review period first." };
  if (DIMENSION_KEYS.some((k) => !Number.isInteger(scores[k]) || scores[k] < 1 || scores[k] > 5)) {
    return { ok: false, error: "Score all three areas first." };
  }

  try {
    const member = await getTeamMember(manager.id, String(employeeId));
    if (!member) return { ok: false, error: "This employee is not on your team." };

    const { mask, restore } = pseudonymise(member.full_name, await getAllNames());
    // A late review must not be judged against months that came after it.
    const history = member.reviews.filter((r) => r.review_month < month);
    const known = new Set([...history.map((r) => r.review_month), month]);
    const draft = mask(comment);

    const coaching = await generateJson({
      system: COACH_SYSTEM,
      input: coachInput({ jobTitle: member.job_title, history, month, scores, draft, mask }),
      schema: COACH_SCHEMA,
      parse: (json) => {
        const parsed = parseCoaching(json, known, draft);
        if (!parsed) throw new AiError("bad_output");
        return parsed;
      },
    });
    return { ok: true, coaching: restore(coaching) };
  } catch (e) {
    return { ok: false, error: aiErrorMessage(e) };
  }
}

export interface PlanState {
  error?: string;
}

/** Employee: turn their own reviews into a saved plan. One plan per review month. */
export async function createGrowthPlan(): Promise<PlanState> {
  const user = await requireUser("employee");

  try {
    const reviews = await getMyReviews(user.id);
    const latest = reviews[0];
    if (!latest) return { error: "You need at least one review before a plan can be made." };

    const { ready, plans } = await getGrowthPlans(user.id, reviews);
    if (!ready) return { error: "Growth plans are not set up yet. Run the growth_plans migration in Supabase." };

    if (plans[0]?.based_on_month !== latest.review_month) {
      const { mask, restore } = pseudonymise(user.full_name, await getAllNames());
      const previous = plans[0]
        ? { month: plans[0].based_on_month, goals: planProgress(plans[0], reviews) }
        : null;
      const known = new Set(reviews.map((r) => r.review_month));

      const plan = restore(
        await generateJson({
          system: PLAN_SYSTEM,
          input: planInput({ jobTitle: user.job_title, reviews, previous, mask }),
          schema: PLAN_SCHEMA,
          parse: (json) => {
            const parsed = parsePlan(json, known);
            if (!parsed) throw new AiError("bad_output");
            return parsed;
          },
        }),
      );

      const { error } = await supabase.from("growth_plans").insert({
        employee_id: user.id,
        based_on_month: latest.review_month,
        ...plan,
      });
      // 23505: another tab saved this month's plan first. Show that one.
      if (error && error.code !== "23505") return { error: "Could not save your plan. Please try again." };
    }
  } catch (e) {
    return { error: aiErrorMessage(e) };
  }

  revalidatePath("/employee");
  return {};
}
