import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { readSession } from "@/lib/session";
import { homeFor } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import type { AppUser } from "@/lib/types";
import { Avatar } from "@/components/ui";
import { LoginForm, type LoginOption } from "@/components/login-form";

/**
 * Sign-in card used on the landing page and on /login.
 * Signed-in visitors get a shortcut to their dashboard instead of the form.
 * Reads cookies and the database, so render it inside <Suspense>.
 */
export async function SignInPanel() {
  const session = await readSession();

  if (session) {
    const { data: me } = await supabase
      .from("app_users")
      .select("full_name, role, job_title")
      .eq("id", session.userId)
      .maybeSingle<Pick<AppUser, "full_name" | "role" | "job_title">>();

    if (me) {
      return (
        <div className="text-center">
          <div className="flex justify-center">
            <Avatar name={me.full_name} size="lg" />
          </div>
          <p className="mt-4 text-sm text-ink-600/70">You&apos;re signed in as</p>
          <p className="text-lg font-semibold text-ink-900">{me.full_name}</p>
          <p className="text-xs capitalize text-ink-600/60">
            {me.role} · {me.job_title}
          </p>
          <Link
            href={homeFor(session.role)}
            className="mt-6 block rounded-xl bg-ink-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-ink-800"
          >
            Open my dashboard →
          </Link>
          <form action={logout} className="mt-3">
            <button type="submit" className="text-sm font-medium text-ink-600 hover:text-ink-900">
              Not you? Log out
            </button>
          </form>
        </div>
      );
    }
  }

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

  const users = (data ?? []) as (LoginOption & Pick<AppUser, "role">)[];
  return (
    <LoginForm
      managers={users.filter((u) => u.role === "manager")}
      employees={users.filter((u) => u.role === "employee")}
      demoPin={process.env.DEMO_PIN || "1234"}
    />
  );
}

export function SignInSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-label="Loading">
      <div className="h-10 rounded-xl bg-frost-100" />
      <div className="h-4 w-40 rounded bg-frost-200" />
      <div className="h-11 rounded-xl bg-frost-100" />
      <div className="h-11 rounded-xl bg-frost-100" />
      <div className="h-11 rounded-xl bg-frost-200" />
    </div>
  );
}
