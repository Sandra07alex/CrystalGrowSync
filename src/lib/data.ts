import "server-only";
import { supabase } from "@/lib/supabase";
import { parsePlan } from "@/lib/ai/parse";
import type { GrowthPlan } from "@/lib/ai/types";
import type { AppUser, Review } from "@/lib/types";

/** First day of the current month in India time, as "YYYY-MM-01". */
export function currentMonthIST(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")!.value;
  const m = parts.find((p) => p.type === "month")!.value;
  return `${y}-${m}-01`;
}

/** "2026-12-01" -> "2026-11-01" */
export function previousMonth(isoMonth: string): string {
  const [y, m] = isoMonth.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

/** Months a manager may still file reviews for (mirrors the DB insert policy). */
export function reviewableMonths(): string[] {
  const cur = currentMonthIST();
  return [cur, previousMonth(cur)];
}

export function formatMonth(isoMonth: string, style: "long" | "short" = "long") {
  const [y, m] = isoMonth.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: style,
    year: "numeric",
    timeZone: "UTC",
  });
}

export function overall(r: Pick<Review, "overall_score">) {
  return Number(r.overall_score);
}

export interface TeamMember extends AppUser {
  reviews: Review[]; // newest first
}

export async function getTeam(managerId: string): Promise<TeamMember[]> {
  const { data: members, error } = await supabase
    .from("app_users")
    .select("*")
    .eq("manager_id", managerId)
    .order("full_name");
  if (error) throw new Error(`Could not load team: ${error.message}`);

  const ids = (members ?? []).map((m) => m.id);
  if (ids.length === 0) return [];

  const { data: reviews, error: rErr } = await supabase
    .from("reviews")
    .select("*")
    .in("employee_id", ids)
    .order("review_month", { ascending: false });
  if (rErr) throw new Error(`Could not load reviews: ${rErr.message}`);

  return (members as AppUser[]).map((m) => ({
    ...m,
    reviews: (reviews as Review[]).filter((r) => r.employee_id === m.id),
  }));
}

/** One member of this manager's team, with reviews (newest first). Null if not on the team. */
export async function getTeamMember(managerId: string, employeeId: string): Promise<TeamMember | null> {
  if (!/^[0-9a-f-]{36}$/i.test(employeeId)) return null;
  const { data: member, error } = await supabase
    .from("app_users")
    .select("*")
    .eq("id", employeeId)
    .eq("manager_id", managerId)
    .eq("role", "employee")
    .maybeSingle<AppUser>();
  if (error) throw new Error(`Could not load employee: ${error.message}`);
  if (!member) return null;
  return { ...member, reviews: await getMyReviews(member.id) };
}

export async function getMyReviews(employeeId: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("employee_id", employeeId)
    .order("review_month", { ascending: false });
  if (error) throw new Error(`Could not load reviews: ${error.message}`);
  return data as Review[];
}

/** id -> full_name for a set of users (e.g. every manager who wrote a review). */
export async function getUserNames(ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (unique.length === 0) return new Map();
  const { data, error } = await supabase.from("app_users").select("id, full_name").in("id", unique);
  if (error) throw new Error(`Could not load names: ${error.message}`);
  return new Map((data ?? []).map((u) => [u.id as string, u.full_name as string]));
}

/** "2026-11-28T10:00:00Z" -> "28 Nov 2026" (India time). */
export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

/** True when a review was submitted after its month had ended (IST). */
export function isLate(r: Pick<Review, "review_month" | "created_at">) {
  const submittedMonth = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).format(new Date(r.created_at)); // "2026-12"
  return `${submittedMonth}-01` > r.review_month;
}

export async function getUserName(id: string | null): Promise<string | null> {
  if (!id) return null;
  const { data } = await supabase.from("app_users").select("full_name").eq("id", id).maybeSingle();
  return data?.full_name ?? null;
}

/** Every full name, used to strip names from AI prompts. */
export async function getAllNames(): Promise<string[]> {
  const { data, error } = await supabase.from("app_users").select("full_name");
  if (error) throw new Error(`Could not load names: ${error.message}`);
  return (data ?? []).map((u) => u.full_name as string);
}

/**
 * An employee's growth plans, newest first. `ready` is false when the
 * growth_plans migration has not been run, so the page can still load.
 */
export async function getGrowthPlans(
  employeeId: string,
  reviews: Review[],
): Promise<{ ready: boolean; plans: GrowthPlan[] }> {
  const { data, error } = await supabase
    .from("growth_plans")
    .select("*")
    .eq("employee_id", employeeId)
    .order("based_on_month", { ascending: false });
  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") return { ready: false, plans: [] };
    throw new Error(`Could not load growth plans: ${error.message}`);
  }
  const known = new Set(reviews.map((r) => r.review_month));
  const plans = (data ?? []).flatMap((row) => {
    const content = parsePlan(row, known);
    return content
      ? [{ ...content, id: row.id as string, based_on_month: row.based_on_month as string, created_at: row.created_at as string }]
      : [];
  });
  return { ready: true, plans };
}
