"use client";

import { startTransition, useActionState, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { login, type LoginState } from "@/app/actions/auth";
import type { AppUser, Role } from "@/lib/types";
import { Avatar } from "@/components/ui";

export type LoginOption = Pick<AppUser, "username" | "full_name" | "job_title" | "department">;

const ROLE_COPY: Record<Role, { title: string; line: string }> = {
  manager: { title: "Welcome, manager", line: "Score your team, write feedback and run the monthly cycle." },
  employee: { title: "Welcome back", line: "See your scores, your trend and every piece of feedback." },
};

const PIN_LEN = 4;

export function LoginForm({
  managers,
  employees,
  demoPin,
  defaultRole = "manager",
}: {
  managers: LoginOption[];
  employees: LoginOption[];
  demoPin: string;
  defaultRole?: Role;
}) {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});
  const [role, setRole] = useState<Role>(defaultRole);
  const [username, setUsername] = useState("");
  const [query, setQuery] = useState("");
  const [pin, setPin] = useState<string[]>(Array(PIN_LEN).fill(""));
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  const people = role === "manager" ? managers : employees;
  const demoUser = people[0];
  const selected = people.find((p) => p.username === username) ?? null;
  const pinValue = pin.join("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? people.filter((p) => `${p.full_name} ${p.job_title} ${p.department}`.toLowerCase().includes(q)) : people;
  }, [people, query]);

  const departments = useMemo(() => [...new Set(employees.map((p) => p.department ?? "Other"))].sort(), [employees]);

  function switchRole(next: Role) {
    if (next === role) return;
    setRole(next);
    setUsername("");
    setQuery("");
    setPin(Array(PIN_LEN).fill(""));
  }

  function pick(u: LoginOption) {
    setUsername(u.username);
    setTimeout(() => pinRefs.current[pin.findIndex((d) => !d) === -1 ? 0 : pin.findIndex((d) => !d)]?.focus(), 0);
  }

  function submitNow(digits: string[], user = username) {
    if (!user || digits.join("").length !== PIN_LEN) return;
    const fd = new FormData();
    fd.set("username", user);
    fd.set("pin", digits.join(""));
    startTransition(() => formAction(fd));
    // Clear the boxes after every attempt so a retry starts fresh
    // (otherwise typing one digit would re-complete the old PIN).
    setPin(Array(PIN_LEN).fill(""));
    setTimeout(() => pinRefs.current[0]?.focus(), 0);
  }

  function setDigit(i: number, raw: string) {
    const digits = raw.replace(/\D/g, "");
    if (!digits) {
      setPin((p) => p.map((d, j) => (j === i ? "" : d)));
      return;
    }
    // supports typing one digit or pasting several
    const next = [...pin];
    for (let k = 0; k < digits.length && i + k < PIN_LEN; k++) next[i + k] = digits[k];
    setPin(next);
    const nextEmpty = next.findIndex((d) => !d);
    if (nextEmpty === -1) {
      pinRefs.current[PIN_LEN - 1]?.blur();
      submitNow(next); // auto-submit when the PIN is complete
    } else {
      pinRefs.current[Math.min(i + digits.length, PIN_LEN - 1)]?.focus();
    }
  }

  function onPinKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !pin[i] && i > 0) pinRefs.current[i - 1]?.focus();
    if (e.key === "ArrowLeft" && i > 0) pinRefs.current[i - 1]?.focus();
    if (e.key === "ArrowRight" && i < PIN_LEN - 1) pinRefs.current[i + 1]?.focus();
  }

  function fillDemo() {
    if (!demoUser) return;
    setUsername(demoUser.username);
    const digits = demoPin.slice(0, PIN_LEN).split("");
    setPin(digits);
    submitNow(digits, demoUser.username);
  }

  // Submit from state ourselves (React 19 resets forms submitted via `action`).
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submitNow(pin);
  }

  const copy = ROLE_COPY[role];

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Sliding role toggle */}
      <div role="tablist" aria-label="Sign in as" className="relative grid grid-cols-2 rounded-2xl bg-frost-100 p-1">
        <span
          aria-hidden
          className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-xl bg-ink-900 shadow-md transition-transform duration-300 ease-out ${
            role === "employee" ? "translate-x-full" : ""
          }`}
        />
        {(["manager", "employee"] as const).map((r) => (
          <button
            key={r}
            type="button"
            role="tab"
            aria-selected={role === r}
            onClick={() => switchRole(r)}
            className={`relative z-10 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition-colors duration-300 ${
              role === r ? "text-white" : "text-ink-600 hover:text-ink-900"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {r === "manager" ? (
                <>
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </>
              ) : (
                <>
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </>
              )}
            </svg>
            {r === "manager" ? "Manager" : "Employee"}
            <span className={`rounded-md px-1.5 text-[10px] tabular-nums ${role === r ? "bg-white/15 text-glacier-300" : "bg-white text-ink-600/60"}`}>
              {r === "manager" ? managers.length : employees.length}
            </span>
          </button>
        ))}
      </div>

      <div key={role} className="animate-[fadein_.3s_ease-out]">
        <p className="text-lg font-semibold text-ink-900">{copy.title}</p>
        <p className="mt-0.5 text-sm text-ink-600/70">{copy.line}</p>
      </div>

      {/* Person picker */}
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor={role === "employee" ? "employee-select" : undefined} className="eyebrow text-ink-600/80">
            Who are you?
          </label>
          {role === "manager" && selected && (
            <button type="button" onClick={() => setUsername("")} className="text-xs font-medium text-glacier-700 hover:underline">
              Change
            </button>
          )}
        </div>

        {role === "employee" ? (
          <div className="relative mt-2">
            {/* No auto-focus to the PIN here: it would interrupt arrow-key browsing. */}
            <select
              id="employee-select"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="min-h-12 w-full cursor-pointer appearance-none truncate rounded-xl border border-frost-300 bg-white py-2.5 pl-3.5 pr-10 text-sm font-medium text-ink-900 focus:border-glacier-500 focus:outline-none focus:ring-4 focus:ring-glacier-500/15"
            >
              <option value="" disabled>
                Select your name
              </option>
              {departments.map((dept) => (
                <optgroup key={dept} label={dept}>
                  {employees
                    .filter((u) => (u.department ?? "Other") === dept)
                    .map((u) => (
                      <option key={u.username} value={u.username}>
                        {u.full_name} · {u.job_title}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        ) : selected ? (
          <div className="mt-2 flex items-center gap-3 rounded-2xl border border-glacier-500/40 bg-glacier-500/5 p-3 ring-4 ring-glacier-500/10">
            <Avatar name={selected.full_name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink-900">{selected.full_name}</p>
              <p className="truncate text-xs text-ink-600/70">
                {selected.job_title} · {selected.department}
              </p>
            </div>
            <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-glacier-600 text-xs text-white">✓</span>
          </div>
        ) : (
          <div className="mt-2">
            {people.length > 4 && (
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${people.length} people`}
                className="mb-2 w-full rounded-xl border border-frost-200 bg-white px-3.5 py-2 text-sm text-ink-900 placeholder:text-ink-600/40 focus:border-glacier-500 focus:outline-none focus:ring-4 focus:ring-glacier-500/15"
              />
            )}
            <div className="grid max-h-52 gap-2 overflow-y-auto pr-1">
              {filtered.map((u) => (
                <button
                  key={u.username}
                  type="button"
                  onClick={() => pick(u)}
                  className="flex items-center gap-2.5 rounded-xl border border-frost-200 bg-white p-2 text-left transition hover:-translate-y-px hover:border-glacier-500/50 hover:shadow-sm"
                >
                  <Avatar name={u.full_name} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-ink-900">
                      {u.full_name}
                    </span>
                    <span className="block truncate text-[11px] text-ink-600/60">{u.job_title}</span>
                  </span>
                </button>
              ))}
              {filtered.length === 0 && <p className="py-4 text-center text-sm text-ink-600/60">No one matches “{query}”.</p>}
            </div>
          </div>
        )}
      </div>

      {/* PIN boxes */}
      <div>
        <p className="eyebrow text-ink-600/80">PIN</p>
        <div className="mt-2 grid grid-cols-4 gap-2.5">
          {pin.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                pinRefs.current[i] = el;
              }}
              value={d}
              onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => onPinKey(i, e)}
              onFocus={(e) => e.target.select()}
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              maxLength={PIN_LEN}
              aria-label={`PIN digit ${i + 1}`}
              type="password"
              className={`h-14 w-full rounded-xl border text-center font-mono text-xl font-semibold text-ink-900 transition focus:outline-none focus:ring-4 ${
                state.error && !pending
                  ? "border-score-1/50 focus:border-score-1 focus:ring-score-1/15"
                  : d
                    ? "border-glacier-500/50 bg-glacier-500/5 focus:border-glacier-500 focus:ring-glacier-500/15"
                    : "border-frost-300 focus:border-glacier-500 focus:ring-glacier-500/15"
              }`}
            />
          ))}
        </div>
      </div>

      {state.error && !pending && (
        <p role="alert" className="rounded-xl bg-score-1/10 px-3.5 py-2.5 text-sm text-score-1">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || !username || pinValue.length !== PIN_LEN}
        className="w-full rounded-xl bg-ink-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-ink-800 focus:outline-none focus:ring-4 focus:ring-glacier-500/25 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Signing in…" : !username ? "Choose your name" : pinValue.length !== PIN_LEN ? "Enter your 4-digit PIN" : `Sign in as ${selected?.full_name.split(" ")[0]}`}
      </button>

      {demoUser && (
        <div className="flex items-center justify-between gap-3 border-t border-frost-200 pt-4">
          <p className="text-xs text-ink-600/60">
            Demo PIN <span className="font-mono font-semibold text-ink-700">{demoPin}</span>
          </p>
          <button
            type="button"
            onClick={fillDemo}
            disabled={pending}
            className="rounded-lg border border-frost-200 bg-frost-50 px-3 py-1.5 text-xs font-semibold text-glacier-700 transition hover:border-glacier-500/40 hover:bg-frost-100 disabled:opacity-50"
          >
            Quick demo as {demoUser.full_name.split(" ")[0]} →
          </button>
        </div>
      )}
    </form>
  );
}
