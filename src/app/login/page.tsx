import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { readSession } from "@/lib/session";
import { homeFor } from "@/lib/dal";
import type { AppUser } from "@/lib/types";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · CrystalGrowSync" };

async function LoginCard() {
  // Already signed in? Skip the form.
  const session = await readSession();
  if (session) redirect(homeFor(session.role));

  const { data, error } = await supabase
    .from("app_users")
    .select("username, full_name, role, job_title, department")
    .order("full_name");

  if (error) {
    return (
      <p className="text-sm text-red-600">
        Could not load users from the database. Check your Supabase settings.
      </p>
    );
  }

  const users = (data ?? []) as Pick<
    AppUser,
    "username" | "full_name" | "role" | "job_title" | "department"
  >[];

  return (
    <LoginForm
      managers={users.filter((u) => u.role === "manager")}
      employees={users.filter((u) => u.role === "employee")}
    />
  );
}

function LoginCardSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-label="Loading">
      <div className="h-4 w-24 rounded bg-slate-200" />
      <div className="h-9 rounded-lg bg-slate-100" />
      <div className="h-4 w-12 rounded bg-slate-200" />
      <div className="h-9 rounded-lg bg-slate-100" />
      <div className="h-10 rounded-lg bg-slate-200" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold text-slate-900">CrystalGrowSync</h1>
          <p className="mt-1 text-sm text-slate-500">Monthly performance check-ins</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <Suspense fallback={<LoginCardSkeleton />}>
            <LoginCard />
          </Suspense>
        </div>

        <p className="mt-4 text-center text-xs text-slate-400">
          Demo: every user signs in with PIN{" "}
          <span className="font-mono">{process.env.DEMO_PIN || "1234"}</span>
        </p>
      </div>
    </main>
  );
}
