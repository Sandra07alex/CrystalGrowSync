"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { requireUser } from "@/lib/dal";
import { getTeamMember, reviewableMonths } from "@/lib/data";
import { COMMENT_MAX, COMMENT_MIN, DIMENSION_KEYS, PLACEHOLDER, type DimensionKey } from "@/lib/rubric";
import type { NewReview, Score } from "@/lib/types";

export interface ReviewFormState {
  error?: string;
  fieldErrors?: Partial<Record<DimensionKey | "comment" | "review_month", string>>;
  values?: { review_month?: string; comment?: string } & Partial<Record<DimensionKey, number>>;
}

function parseScore(v: FormDataEntryValue | null): Score | null {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? (n as Score) : null;
}

export async function submitReview(
  employeeId: string,
  _prev: ReviewFormState,
  formData: FormData,
): Promise<ReviewFormState> {
  // Server Actions are public endpoints: always re-check who is calling.
  const manager = await requireUser("manager");

  const member = await getTeamMember(manager.id, employeeId);
  if (!member) return { error: "This employee is not on your team." };

  const review_month = String(formData.get("review_month") ?? "");
  const comment = String(formData.get("comment") ?? "").trim();
  const scores = Object.fromEntries(DIMENSION_KEYS.map((k) => [k, parseScore(formData.get(k))])) as Record<
    DimensionKey,
    Score | null
  >;

  const values: ReviewFormState["values"] = {
    review_month,
    comment,
    ...Object.fromEntries(DIMENSION_KEYS.map((k) => [k, scores[k] ?? undefined])),
  };

  // ---- validation ----
  const fieldErrors: ReviewFormState["fieldErrors"] = {};
  if (!reviewableMonths().includes(review_month)) {
    fieldErrors.review_month = "Reviews can only be filed for this month or last month.";
  } else if (member.reviews.some((r) => r.review_month === review_month)) {
    fieldErrors.review_month = "This month has already been reviewed.";
  }
  for (const k of DIMENSION_KEYS) {
    if (!scores[k]) fieldErrors[k] = "Pick a score from 1 to 5.";
  }
  if (comment.length < COMMENT_MIN) {
    fieldErrors.comment = `Write at least ${COMMENT_MIN} characters so the feedback is useful.`;
  } else if (comment.length > COMMENT_MAX) {
    fieldErrors.comment = `Keep it under ${COMMENT_MAX} characters.`;
  } else if (PLACEHOLDER.test(comment)) {
    fieldErrors.comment = "Replace the [add …] placeholders with real details, or delete them.";
  }
  if (Object.keys(fieldErrors).length) {
    return { error: "Please fix the highlighted fields.", fieldErrors, values };
  }

  // ---- insert ----
  const row: NewReview = {
    employee_id: member.id,
    manager_id: manager.id,
    review_month,
    output_quality: scores.output_quality!,
    attendance: scores.attendance!,
    teamwork: scores.teamwork!,
    comment,
  };

  const { error } = await supabase.from("reviews").insert(row);

  if (error) {
    // Map database rules (see supabase/migrations) to friendly messages.
    const msg =
      error.code === "23505"
        ? `${member.full_name} already has a review for this month.`
        : error.code === "42501"
          ? "This month is closed for new reviews."
          : error.code === "23514"
            ? "The review did not pass validation. Check the scores and comment."
            : "Could not save the review. Please try again.";
    return { error: msg, values };
  }

  revalidatePath("/manager");
  revalidatePath(`/manager/review/${member.id}`);
  redirect(`/manager?saved=${member.id}`);
}
