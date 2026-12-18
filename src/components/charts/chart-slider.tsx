"use client";

import { useRef, useState, type ReactNode } from "react";

export interface Slide {
  key: string;
  label: string;
  content: ReactNode;
}

/** One full-width chart at a time. Change it with the tabs, the arrows or a swipe. */
export function ChartSlider({ label, slides, compact = false }: { label: string; slides: Slide[]; compact?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  function go(i: number) {
    const el = track.current;
    if (!el || i < 0 || i >= slides.length) return;
    el.scrollTo({ left: i * el.clientWidth }); // smooth or instant: set in CSS below
  }

  const arrow = (dir: -1 | 1) => {
    const target = slides[active + dir];
    return (
      <button
        type="button"
        onClick={() => go(active + dir)}
        aria-disabled={!target}
        aria-label={dir === 1 ? "Next graph" : "Previous graph"}
        title={target?.label}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-frost-300 bg-white text-ink-800 transition hover:bg-frost-50 aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-white"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d={dir === 1 ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7"} />
        </svg>
      </button>
    );
  };

  return (
    <section aria-label={label} className="mt-6 min-w-0 overflow-hidden rounded-2xl border border-frost-200 bg-white">
      <div className="flex items-start justify-between gap-3 border-b border-frost-200 px-4 py-3 sm:items-center sm:px-6">
        <div role="group" aria-label="Choose a graph" className="flex flex-1 flex-wrap gap-1.5">
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              aria-pressed={i === active}
              onClick={() => go(i)}
              className={`min-h-11 rounded-xl px-3.5 text-sm font-semibold transition ${
                i === active ? "bg-ink-900 text-white" : "bg-frost-50 text-ink-600 hover:bg-frost-100"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div className="flex shrink-0 gap-2">
          {arrow(-1)}
          {arrow(1)}
        </div>
      </div>

      <div
        ref={track}
        onScroll={(e) => setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((s, i) => (
          <div
            key={s.key}
            role="group"
            aria-label={`${s.label}, ${i + 1} of ${slides.length}`}
            inert={i !== active}
            className={`flex w-full shrink-0 snap-start snap-always flex-col justify-center px-5 py-6 sm:px-8 ${compact ? "lg:py-4" : "sm:py-8"}`}
          >
            {s.content}
          </div>
        ))}
      </div>
    </section>
  );
}
