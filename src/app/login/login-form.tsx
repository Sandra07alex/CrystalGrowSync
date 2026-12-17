"use client";

import { useActionState, useRef, useState } from "react";
import { login, type LoginState } from "@/app/actions/auth";
import type { AppUser } from "@/lib/types";

type Option = Pick<AppUser, "username" | "full_name" | "job_title" | "department">;

const field =
  "mt-1.5 block w-full rounded-xl border border-frost-300 bg-white px-3.5 py-2.5 text-sm text-ink-900 shadow-sm transition placeholder:text-ink-600/40 focus:border-glacier-500 focus:outline-none focus:ring-4 focus:ring-glacier-500/15";

export function LoginForm({
  managers,
  employees,
  demoPin,
}: {
  managers: Option[];
  employees: Option[];
  demoPin: string;
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [username, setUsername] = useState(state.username ?? "");
  const pinRef = useRef<HTMLInputElement>(null);

  const label = (u: Option) => `${u.full_name}${u.job_title ? ` — ${u.job_title}` : ""}`;

  const demo = [
    managers[0] && { tag: "Manager", user: managers[0] },
    employees[0] && { tag: "Employee", user: employees[0] },
  ].filter(Boolean) as { tag: string; user: Option }[];

  function tryAs(u: Option) {
    setUsername(u.username);
    if (pinRef.current) {
      pinRef.current.value = demoPin;
      pinRef.current.focus();
    }
  }

  return (
    <form action={action} className="space-y-5">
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
            Select your name
          </option>
          <optgroup label="Managers">
            {managers.map((u) => (
              <option key={u.username} value={u.username}>
                {label(u)}
              </option>
            ))}
          </optgroup>
          <optgroup label="Employees">
            {employees.map((u) => (
              <option key={u.username} value={u.username}>
                {label(u)}
              </option>
            ))}
          </optgroup>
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
        {pending ? "Signing in…" : "Sign in"}
      </button>

      {demo.length > 0 && (
        <div className="border-t border-frost-200 pt-5">
          <p className="eyebrow text-ink-600/60">
            Demo access · PIN <span className="font-mono normal-case tracking-normal">{demoPin}</span>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {demo.map(({ tag, user }) => (
              <button
                key={user.username}
                type="button"
                onClick={() => tryAs(user)}
                className="rounded-xl border border-frost-200 bg-frost-50 px-3 py-2 text-left transition hover:border-glacier-500/40 hover:bg-frost-100"
              >
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-glacier-600">
                  {tag}
                </span>
                <span className="block truncate text-sm font-medium text-ink-900">{user.full_name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </form>
  );
}
