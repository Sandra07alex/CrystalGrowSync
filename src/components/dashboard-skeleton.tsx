export function DashboardSkeleton() {
  return (
    <div className="animate-pulse" aria-label="Loading">
      <div className="h-[65px] border-b border-frost-200 bg-white" />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-frost-200" />
          <div>
            <div className="h-7 w-56 rounded bg-frost-200" />
            <div className="mt-2 h-4 w-40 rounded bg-frost-100" />
          </div>
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.2fr_1.6fr]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-80 rounded-3xl border border-frost-200 bg-white" />
          ))}
        </div>
        <div className="mt-6 h-72 rounded-3xl border border-frost-200 bg-white" />
      </div>
    </div>
  );
}
