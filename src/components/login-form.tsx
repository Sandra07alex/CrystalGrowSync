"use client";

import { startTransition, useActionState, useRef, useState, type FormEvent } from "react";
import { login, type LoginState } from "@/app/actions/auth";
import type { AppUser, Role } from "@/lib/types";

export type LoginOption = Pick<AppUser, "username" | "full_name" | "job_title" | "department">;

const field =
  "mt-1.5 block w-full rounded-xl border border-frost-300 bg-white px-3.5 py-2.5 text-sm text-ink-900 shadow-sm transition placeholder:text-ink-600/40 focus:border-glacier-500 focus:outline-none focus:ring-4 focus:ring-glacier-500/15";

const ROLE_COPY: Record<Role, { title: string; line: string; pick: string }> = {
  manager: {
    title: "Manager sign in",
    line: "Score your team, write feedback and track the monthly cycle.",
    pick: "Select your name (manager)",
  },
  employee: {
    title: "Employee sign in",
    line: "See your scores, your trend and every piece of feedback.",
    pick: "Select your name (employee)",
  },
};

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
  const pinRef = useRef<HTMLInputElement>(null);

  const people = role === "manager" ? managers : employees;
  const demoUser = people[0];
  const copy = ROLE_COPY[role];

  function switchRole(next: Role) {
    if (next === role) return;
    setRole(next);
    setUsername("");
    if (pinRef.current) pinRef.current.value = "";
  }

  function fillDemo() {
    if (!demoUser) return;
    setUsername(demoUser.username);
    if (pinRef.current) {
      pinRef.current.value = demoPin;
      pinRef.current.focus();
    }
  }

  // Submit from the form ourselves so React 19 does not reset the selected
  // name after a failed attempt (it resets forms submitted via `action`).
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  const label = (u: LoginOption) => `${u.full_name}${u.job_title ? ` — ${u.job_title}` : ""}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Role toggle */}
      <div
        role="tablist"
        aria-label="Sign in as"
        className="grid grid-cols-2 gap-1 rounded-xl border border-frost-200 bg-frost-100 p-1"
      >
        {(["manager", "employee"] as const).map((r) => {
          const active = role === r;
          return (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => switchRole(r)}
              className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                active ? "bg-ink-900 text-white shadow-sm" : "text-ink-600 hover:bg-white hover:text-ink-900"
              }`}
            >
              {r === "manager" ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              )}
              {r === "manager" ? "Manager" : "Employee"}
            </button>
          );
        })}
      </div>

      <div>
        <p className="text-base font-semibold text-ink-900">{copy.title}</p>
        <p className="mt-0.5 text-sm text-ink-600/70">{copy.line}</p>
      </div>

      <div>
        <label htmlFor="username" className="eyebrow text-ink-600/80">
          Who are you?
        </label>
        <select
          id="username"
          name="username"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className={field}
        >
          <option value="" disabled>
            {copy.pick}
          </option>
          {people.map((u) => (
            <option key={u.username} value={u.username}>
              {label(u)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="pin" className="eyebrow text-ink-600/80">
          PIN
        </label>
        <input
          ref={pinRef}
          id="pin"
          name="pin"
          type="password"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          autoComplete="current-password"
          required
          placeholder="••••"
          className={`${field} font-mono tracking-[0.4em]`}
        />
      </div>

      {state.error && (
        <p role="alert" className="rounded-xl bg-score-1/10 px-3.5 py-2.5 text-sm text-score-1">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-ink-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-ink-800 focus:outline-none focus:ring-4 focus:ring-glacier-500/25 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Signing in…" : `Sign in as ${role === "manager" ? "manager" : "employee"}`}
      </button>

      {demoUser && (
        <div className="flex items-center justify-between gap-3 border-t border-frost-200 pt-4">
          <p className="text-xs text-ink-600/60">
            Demo PIN <span className="font-mono font-semibold text-ink-700">{demoPin}</span>
          </p>
          <button
            type="button"
            onClick={fillDemo}
            className="rounded-lg border border-frost-200 bg-frost-50 px-3 py-1.5 text-xs font-semibold text-glacier-700 transition hover:border-glacier-500/40 hover:bg-frost-100"
          >
            Try as {demoUser.full_name} →
          </button>
        </div>
      )}
    </form>
  );
}
