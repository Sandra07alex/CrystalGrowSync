/** Shared bits for AI-written content, so it is always marked as AI. */

export function AiTag({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
        dark ? "bg-white/10 text-glacier-300 ring-white/15" : "bg-glacier-500/10 text-glacier-700 ring-glacier-500/25"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="currentColor" aria-hidden>
        <path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z" />
      </svg>
      AI
    </span>
  );
}

/** The review months behind a claim, so people can check it. */
export function Months({ months }: { months: string[] }) {
  return (
    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-600/70">
      Based on
      {months.map((m) => (
        <span key={m} className="rounded bg-frost-100 px-1.5 py-0.5 font-medium text-ink-700">
          {shortMonth(m)}
        </span>
      ))}
    </p>
  );
}

/** "2026-11-01" -> "Nov 2026" */
export function shortMonth(iso: string) {
  const [y, m] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
    />
  );
}
