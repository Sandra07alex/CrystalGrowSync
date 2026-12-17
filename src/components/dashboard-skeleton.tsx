export function DashboardSkeleton() {
  return (
    <div className="animate-pulse" aria-label="Loading">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="h-5 w-36 rounded bg-slate-200" />
          <div className="h-9 w-9 rounded-full bg-slate-200" />
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 py-8">
        <div className="h-6 w-48 rounded bg-slate-200" />
        <div className="mt-2 h-4 w-32 rounded bg-slate-100" />
        <div className="mt-8 h-40 rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}
