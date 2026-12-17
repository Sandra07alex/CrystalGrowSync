import type { Metadata } from "next";
import { requireUser } from "@/lib/dal";
import { AppHeader } from "@/components/app-header";

export const metadata: Metadata = { title: "My reviews · CrystalGrowSync" };

export default async function EmployeePage() {
  const user = await requireUser("employee");

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <h1 className="text-xl font-semibold text-slate-900">
          Welcome, {user.full_name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {user.job_title} · {user.department}
        </p>
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-400">
          Your review timeline — coming in Phase 5
        </div>
      </main>
    </>
  );
}
