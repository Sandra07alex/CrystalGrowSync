import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { readSession } from "@/lib/session";
import { homeFor } from "@/lib/dal";
import type { AppUser } from "@/lib/types";
import { CrystalMark, Wordmark } from "@/components/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in · CrystalGrowSync" };

const VALUES = [
  { name: "Integrity", line: "Honest, specific feedback every month." },
  { name: "Ownership", line: "Everyone sees their own history." },
  { name: "Agility", line: "Spot a slipping trend early." },
  { name: "Excellence", line: "Recognise who sets the standard." },
];

const DIMENSIONS = ["Output Quality", "Attendance", "Teamwork"];

async function LoginCard() {
  const session = await readSession();
  if (session) redirect(homeFor(session.role));

  const { data, error } = await supabase
    .from("app_users")
    .select("username, full_name, role, job_title, department")
    .order("full_name");

  if (error) {
    return (
      <p className="rounded-lg bg-score-1/10 px-3 py-2 text-sm text-score-1">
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
      demoPin={process.env.DEMO_PIN || "1234"}
    />
  );
}

function LoginCardSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-label="Loading">
      <div className="h-3 w-24 rounded bg-frost-200" />
      <div className="h-11 rounded-xl bg-frost-100" />
      <div className="h-3 w-12 rounded bg-frost-200" />
      <div className="h-11 rounded-xl bg-frost-100" />
      <div className="h-11 rounded-xl bg-frost-200" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="grid flex-1 lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-ink-900 text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="bg-facets absolute inset-0" />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-glacier-500/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-glacier-700/25 blur-3xl" />
        <CrystalMark className="absolute -bottom-10 right-10 h-72 w-72 opacity-[0.07]" />

        <div className="relative">
          <Wordmark tone="light" />
        </div>

        <div className="relative max-w-md">
          <p className="eyebrow text-glacier-300">Crystal Group · Monthly check-ins</p>
          <h1 className="mt-4 text-4xl font-bold uppercase leading-[1.05] tracking-tight xl:text-5xl">
            Performance,
            <br />
            <span className="text-glacier-400">kept in range.</span>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-frost-200/80">
            The cold chain runs on precision. So should feedback. Score your team every month,
            keep a clear record, and help every person grow.
          </p>

          <div className="mt-8 flex flex-wrap gap-2">
            {DIMENSIONS.map((d) => (
              <span
                key={d}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-frost-200"
              >
                {d} <span className="text-glacier-400">1–5</span>
              </span>
            ))}
          </div>
        </div>

        <div className="relative grid grid-cols-2 gap-x-8 gap-y-5 border-t border-white/10 pt-8">
          {VALUES.map((v) => (
            <div key={v.name}>
              <p className="text-sm font-semibold text-white">{v.name}</p>
              <p className="mt-0.5 text-xs text-frost-300/70">{v.line}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center bg-frost-50 px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Wordmark />
          </div>

          <p className="eyebrow text-glacier-600">Welcome back</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink-900">
            Sign in to your workspace
          </h2>
          <p className="mt-1.5 text-sm text-ink-600/80">
            Managers record reviews. Employees track their growth.
          </p>

          <div className="mt-8 rounded-2xl border border-frost-200 bg-white p-6 shadow-[0_1px_2px_rgb(10_26_46/0.04),0_8px_24px_-12px_rgb(10_26_46/0.12)]">
            <Suspense fallback={<LoginCardSkeleton />}>
              <LoginCard />
            </Suspense>
          </div>

          <p className="mt-6 text-center text-xs text-ink-600/60">
            Internal prototype · Crystal Group
          </p>
        </div>
      </section>
    </main>
  );
}
