/** Original faceted-crystal mark for CrystalGrowSync (not Crystal Group's logo). */
export function CrystalMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="cgs-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8fdcfb" />
          <stop offset="1" stopColor="#0a87c4" />
        </linearGradient>
        <linearGradient id="cgs-b" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4cc6f5" />
          <stop offset="1" stopColor="#0b6c9e" />
        </linearGradient>
      </defs>
      {/* hexagonal gem split into facets */}
      <path d="M16 2 L28 9 L16 16 Z" fill="url(#cgs-a)" />
      <path d="M16 2 L4 9 L16 16 Z" fill="#d3e5f2" />
      <path d="M4 9 L4 23 L16 16 Z" fill="url(#cgs-b)" />
      <path d="M28 9 L28 23 L16 16 Z" fill="#18a8e6" />
      <path d="M4 23 L16 30 L16 16 Z" fill="#0b6c9e" />
      <path d="M28 23 L16 30 L16 16 Z" fill="url(#cgs-a)" opacity="0.85" />
    </svg>
  );
}

export function Wordmark({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const main = tone === "light" ? "text-white" : "text-ink-900";
  const sub = tone === "light" ? "text-glacier-300" : "text-glacier-600";
  return (
    <span className="flex items-center gap-2.5">
      <CrystalMark />
      <span className="leading-none">
        <span className={`block text-[15px] font-semibold tracking-tight ${main}`}>
          Crystal<span className={sub}>GrowSync</span>
        </span>
        <span className={`eyebrow mt-1 block !text-[9px] ${tone === "light" ? "text-frost-300/70" : "text-ink-600/70"}`}>
          People performance
        </span>
      </span>
    </span>
  );
}
