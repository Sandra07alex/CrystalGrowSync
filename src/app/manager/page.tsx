import type { Metadata } from "next";
import { requireUser } from "@/lib/dal";
import { AppHeader } from "@/components/app-header";

export const metadata: Metadata = { title: "Manager · CrystalGrowSync" };

export default async function ManagerPage() {
  const user = await requireUser("manager");

  return (
    <>
      <AppHeader user={user} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <h1 className="text-xl font-semibold text-slate-900">
          Welcome, {user.full_name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{user.department} team</p>
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-400">
          Team list and review form — coming in Phase 4
        </div>
      </main>
    </>
  );
}
