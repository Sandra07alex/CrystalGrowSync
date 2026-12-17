import { Suspense } from "react";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { homeFor } from "@/lib/dal";

async function RedirectToHome(): Promise<null> {
  const session = await readSession();
  redirect(session ? homeFor(session.role) : "/login");
}

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-slate-50">
      <Suspense fallback={<p className="text-sm text-slate-400">Loading…</p>}>
        <RedirectToHome />
      </Suspense>
    </main>
  );
}
