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
    <main className="flex flex-1 items-center justify-center bg-ink-900">
      <Suspense fallback={<p className="eyebrow text-glacier-300">Loading…</p>}>
        <RedirectToHome />
      </Suspense>
    </main>
  );
}
