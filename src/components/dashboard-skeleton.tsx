export function DashboardSkeleton() {
  return (
    <div className="animate-pulse" aria-label="Loading">
      <div className="h-[61px] border-b border-ink-800 bg-ink-900" />
      <div className="bg-ink-900 pb-24 pt-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="h-3 w-40 rounded bg-white/10" />
          <div className="mt-3 h-8 w-72 rounded bg-white/15" />
          <div className="mt-3 h-4 w-96 max-w-full rounded bg-white/10" />
        </div>
      </div>
      <div className="mx-auto -mt-16 grid max-w-6xl grid-cols-2 gap-4 px-4 sm:px-6 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-2xl border border-frost-200 bg-white" />
        ))}
      </div>
      <div className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
        <div className="h-72 rounded-2xl border border-frost-200 bg-white" />
      </div>
    </div>
  );
}
