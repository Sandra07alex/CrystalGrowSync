import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center bg-frost-50 px-4">
      <div className="max-w-sm text-center">
        <p className="eyebrow text-glacier-600">Not on your team</p>
        <h1 className="mt-2 text-xl font-semibold text-ink-900">We couldn&apos;t find that team member</h1>
        <p className="mt-1 text-sm text-ink-600/70">You can only review people who report to you.</p>
        <Link
          href="/manager"
          className="mt-5 inline-block rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-800"
        >
          Back to roster
        </Link>
      </div>
    </main>
  );
}
