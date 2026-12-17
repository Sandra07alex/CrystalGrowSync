import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { readSession } from "@/lib/session";
import type { AppUser, Role } from "@/lib/types";

export function homeFor(role: Role) {
  return role === "manager" ? "/manager" : "/employee";
}

/**
 * Returns the logged-in user, or redirects.
 * - No/invalid session  -> /login
 * - Wrong role for page -> that user's own dashboard
 */
export const requireUser = cache(async (role?: Role): Promise<AppUser> => {
  const session = await readSession();
  if (!session) redirect("/login");

  const { data: user, error } = await supabase
    .from("app_users")
    .select("*")
    .eq("id", session.userId)
    .maybeSingle<AppUser>();

  // User deleted or role changed since login -> force a fresh login.
  if (error || !user || user.role !== session.role) redirect("/login");

  if (role && user.role !== role) redirect(homeFor(user.role));

  return user;
});
