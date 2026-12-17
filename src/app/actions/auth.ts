"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { createSession, deleteSession } from "@/lib/session";
import { homeFor } from "@/lib/dal";
import type { AppUser } from "@/lib/types";

export interface LoginState {
  error?: string;
  username?: string;
}

function pinMatches(input: string) {
  // Hardcoded demo PIN (per the brief). Kept server-side only.
  const expected = process.env.DEMO_PIN || "1234";
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const pin = String(formData.get("pin") ?? "").trim();

  if (!username) return { error: "Please choose your name." };
  if (!/^\d{4}$/.test(pin)) return { error: "PIN must be 4 digits.", username };

  const { data: user, error } = await supabase
    .from("app_users")
    .select("id, role")
    .eq("username", username)
    .maybeSingle<Pick<AppUser, "id" | "role">>();

  if (error) return { error: "Could not reach the database. Try again.", username };

  // Same message for unknown user and wrong PIN, so nothing leaks.
  if (!user || !pinMatches(pin)) return { error: "Incorrect name or PIN.", username };

  await createSession({ userId: user.id, role: user.role });
  redirect(homeFor(user.role));
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
