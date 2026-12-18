import type { Metadata } from "next";
import { Suspense } from "react";
import { CrystalMark, Wordmark } from "@/components/brand";
import { SignInPanel, SignInSkeleton } from "@/components/sign-in-panel";
import { Icon, ScoreMeter } from "@/components/ui";

export const metadata: Metadata = {
  title: "CrystalGrowSync · Monthly performance check-ins for Crystal Group",
  description:
    "Managers score their team every month on Output Quality, Attendance and Teamwork. Employees see their scores, trend and feedback in one timeline.",
};

const NAV = [
  { href: "#features", label: "Features" },
  { href: "#how", label: "How it works" },
  { href: "#scale", label: "Scoring" },
  { href: "#values", label: "Values" },
];

const MANAGER_FEATURES = [
  "Monthly roster showing who is reviewed and who is due",
  "Score 1–5 on Output Quality, Attendance and Teamwork",
  "Shared rubric: every level has a written definition",
  "Needs-attention list for low or slipping scores",
  "Last four reviews beside the form for consistency",
];

const EMPLOYEE_FEATURES = [
  "Latest score, change and strongest area at a glance",
  "Month-by-month timeline of scores and feedback",
  "Trend chart across all three areas",
  "Every comment with who wrote it and when",
  "Only you and your manager see your reviews",
];

const STEPS = [
  {
    n: "01",
    title: "Score",
    text: "Each month the manager rates three areas from 1 to 5. Every level has a written definition, so a 4 means the same thing on every team.",
  },
  {
    n: "02",
    title: "Explain",
    text: "A written comment is required: what went well, what to improve and one concrete next step.",
  },
  {
    n: "03",
    title: "Grow",
    text: "The employee sees the review in their timeline, alongside every earlier month and their trend.",
  },
];

const SCALE = [
  { n: 1, label: "Critical", color: "bg-score-1" },
  { n: 2, label: "Below range", color: "bg-score-2" },
  { n: 3, label: "In range", color: "bg-score-3" },
  { n: 4, label: "Strong", color: "bg-score-4" },
  { n: 5, label: "Excellent", color: "bg-score-5" },
];

const VALUES = [
  { name: "Integrity", line: "Honest, specific feedback every month, recorded and never edited after the fact." },
  { name: "Ownership", line: "Every employee owns their history: scores, trend and every comment." },
  { name: "Agility", line: "Slipping trends surface early, while there is still time to act." },
  { name: "Excellence", line: "A shared rubric makes it clear who is setting the standard." },
];

function Check() {
  return (
    <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-glacier-500" fill="currentColor" aria-hidden>
      <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0z" />
    </svg>
  );
}

/** Static illustration of a review card (sample data, clearly labelled). */
function PreviewCard() {
  const rows = [
    { label: "Output Quality", score: 4 },
    { label: "Attendance", score: 5 },
    { label: "Teamwork", score: 4 },
  ];
  return (
    <div className="relative">
      <div className="absolute -inset-6 rounded-[2rem] bg-glacier-500/20 blur-2xl" />
      <div className="relative rounded-2xl border border-white/10 bg-white p-6 text-ink-900 shadow-2xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="eyebrow text-glacier-600">Sample review</p>
            <p className="mt-1 font-semibold">December check-in</p>
          </div>
          <span className="rounded-lg bg-score-4/10 px-2.5 py-1 text-sm font-bold tabular-nums text-glacier-700 ring-1 ring-inset ring-score-4/25">
            4.33
          </span>
        </div>
        <div className="mt-5 space-y-4">
          {rows.map((r) => (
            <div key={r.label}>
              <div className="flex justify-between text-xs">
                <span className="font-medium text-ink-700">{r.label}</span>
                <span className="font-semibold tabular-nums">{r.score}</span>
              </div>
              <div className="mt-1.5">
                <ScoreMeter score={r.score} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-5 rounded-xl bg-frost-50 p-3.5 text-sm leading-relaxed text-ink-700">
          “Clean handovers all month and zero missed dispatch slots. Next month, lead the Friday stand-up.”
        </p>
      </div>
      <div className="relative -mt-4 ml-auto mr-4 w-fit rounded-xl border border-white/10 bg-ink-800 px-4 py-2.5 text-xs text-frost-200 shadow-xl">
        <span className="text-score-5">▲ 0.33</span> vs November · <span className="text-glacier-300">Strong</span>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-ink-800 bg-ink-900/90 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#top" aria-label="CrystalGrowSync home">
            <Wordmark tone="light" />
          </a>
          <div className="hidden items-center gap-7 md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="text-sm text-frost-200/80 transition hover:text-white">
                {n.label}
              </a>
            ))}
          </div>
          <a
            href="#signin"
            className="rounded-lg bg-glacier-500 px-4 py-2 text-sm font-semibold text-ink-950 transition hover:bg-glacier-400"
          >
            Sign in
          </a>
        </nav>
      </header>

      <main id="top" className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-ink-900 text-white">
          <div className="bg-facets absolute inset-0" />
          <div className="absolute -right-24 -top-24 h-[28rem] w-[28rem] rounded-full bg-glacier-500/20 blur-3xl" />
          <div className="absolute -bottom-40 -left-20 h-96 w-96 rounded-full bg-glacier-700/25 blur-3xl" />
          <CrystalMark className="absolute -bottom-16 left-1/2 h-80 w-80 opacity-[0.05]" />

          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-28">
            <div>
              <p className="eyebrow text-glacier-300">Crystal Group · People performance</p>
              <h1 className="mt-5 text-5xl font-bold uppercase leading-[1.02] tracking-tight sm:text-6xl">
                Performance,
                <br />
                <span className="text-glacier-400">kept in range.</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-frost-200/80">
                The cold chain runs on precision. So should feedback. Monthly check-ins on Output Quality, Attendance
                and Teamwork, with every score explained and every month on record.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <a
                  href="#signin"
                  className="rounded-xl bg-glacier-500 px-6 py-3 text-sm font-semibold text-ink-950 shadow-lg shadow-glacier-500/20 transition hover:bg-glacier-400"
                >
                  Sign in to your workspace
                </a>
                <a
                  href="#how"
                  className="rounded-xl border border-white/15 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/5"
                >
                  See how it works
                </a>
              </div>
              <div className="mt-10 flex flex-wrap gap-2">
                {["Output Quality", "Attendance", "Teamwork"].map((d) => (
                  <span key={d} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-frost-200">
                    {d} <span className="text-glacier-400">1–5</span>
                  </span>
                ))}
              </div>
            </div>
            <div className="mx-auto w-full max-w-sm lg:max-w-md">
              <PreviewCard />
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="eyebrow text-glacier-600">One tool, two views</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
                Built for the people giving feedback and the people receiving it.
              </h2>
            </div>
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              {[
                { tag: "For managers", title: "Run the monthly cycle in minutes", icon: Icon.users, items: MANAGER_FEATURES, dark: true },
                { tag: "For employees", title: "See exactly where you stand", icon: Icon.trendUp, items: EMPLOYEE_FEATURES, dark: false },
              ].map((c) => (
                <article
                  key={c.tag}
                  className={`relative overflow-hidden rounded-3xl border p-8 ${
                    c.dark ? "border-ink-800 bg-ink-900 text-white" : "border-frost-200 bg-white text-ink-900"
                  }`}
                >
                  {c.dark && <div className="bg-facets absolute inset-0" />}
                  <div className="relative">
                    <span
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${
                        c.dark ? "bg-glacier-500/15 text-glacier-300" : "bg-glacier-500/10 text-glacier-600"
                      }`}
                    >
                      {c.icon}
                    </span>
                    <p className={`eyebrow mt-6 ${c.dark ? "text-glacier-300" : "text-glacier-600"}`}>{c.tag}</p>
                    <h3 className="mt-2 text-xl font-semibold tracking-tight">{c.title}</h3>
                    <ul className="mt-6 space-y-3">
                      {c.items.map((i) => (
                        <li key={i} className={`flex gap-3 text-sm ${c.dark ? "text-frost-200/85" : "text-ink-700"}`}>
                          <Check />
                          {i}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 border-y border-frost-200 bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="eyebrow text-glacier-600">How it works</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
                Three steps, once a month.
              </h2>
            </div>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.n} className="relative rounded-2xl border border-frost-200 bg-frost-50 p-7">
                  <span className="font-mono text-sm font-semibold text-glacier-600">{s.n}</span>
                  <h3 className="mt-3 text-lg font-semibold text-ink-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-600/80">{s.text}</p>
                  {i < STEPS.length - 1 && (
                    <span aria-hidden className="absolute -right-4 top-1/2 hidden h-px w-8 bg-frost-300 md:block" />
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Scale */}
        <section id="scale" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
            <div>
              <p className="eyebrow text-glacier-600">The scoring scale</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
                Read it like a temperature monitor.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-600/80">
                3 to 5 is in range. Below 3, or a drop of half a point or more, puts someone on the manager&apos;s
                needs-attention list, so the conversation happens while it can still help.
              </p>
            </div>
            <div className="rounded-3xl border border-frost-200 bg-white p-6 sm:p-8">
              <div className="flex h-3 overflow-hidden rounded-full">
                {SCALE.map((s) => (
                  <span key={s.n} className={`flex-1 ${s.color}`} />
                ))}
              </div>
              <ul className="mt-6 grid grid-cols-5 gap-2 text-center">
                {SCALE.map((s) => (
                  <li key={s.n}>
                    <p className="text-2xl font-bold tabular-nums text-ink-900">{s.n}</p>
                    <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-ink-600/70">{s.label}</p>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-center justify-between rounded-xl bg-frost-50 px-4 py-3 text-xs text-ink-600">
                <span>
                  <span className="font-semibold text-score-2">Out of range</span> · below 3.0
                </span>
                <span>
                  <span className="font-semibold text-[#0b8a7e]">In range</span> · 3.0 to 5.0
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section id="values" className="scroll-mt-20 relative overflow-hidden bg-ink-900 py-20 text-white sm:py-24">
          <div className="bg-facets absolute inset-0" />
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <p className="eyebrow text-glacier-300">Grounded in Crystal Group values</p>
            <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              Feedback that reflects how we work.
            </h2>
            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
              {VALUES.map((v) => (
                <div key={v.name} className="bg-ink-900 p-7">
                  <p className="text-lg font-semibold">{v.name}</p>
                  <p className="mt-2 text-sm leading-relaxed text-frost-200/70">{v.line}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Sign in */}
        <section id="signin" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_440px]">
            <div>
              <p className="eyebrow text-glacier-600">Sign in</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
                Pick your role and open your workspace.
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-ink-600/80">
                Managers land on their team roster. Employees land on their own growth timeline. Use the toggle to
                switch between the two.
              </p>
              <div className="mt-8 grid max-w-md gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-frost-200 bg-white p-4">
                  <p className="text-sm font-semibold text-ink-900">Manager</p>
                  <p className="mt-1 text-xs text-ink-600/70">2 managers · 10 people each</p>
                </div>
                <div className="rounded-2xl border border-frost-200 bg-white p-4">
                  <p className="text-sm font-semibold text-ink-900">Employee</p>
                  <p className="mt-1 text-xs text-ink-600/70">20 people · Operations &amp; Engineering</p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-frost-200 bg-white p-6 shadow-[0_1px_2px_rgb(10_26_46/0.04),0_24px_48px_-24px_rgb(10_26_46/0.25)] sm:p-8">
              <Suspense fallback={<SignInSkeleton />}>
                <SignInPanel />
              </Suspense>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-ink-800 bg-ink-950 text-frost-200/70">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Wordmark tone="light" />
          <div className="flex flex-wrap gap-6 text-sm">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="hover:text-white">
                {n.label}
              </a>
            ))}
            <a href="#signin" className="hover:text-white">
              Sign in
            </a>
          </div>
          <p className="text-xs">Internal prototype for Crystal Group</p>
        </div>
      </footer>
    </div>
  );
}
