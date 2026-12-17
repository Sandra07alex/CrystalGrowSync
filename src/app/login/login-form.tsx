"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/actions/auth";
import type { AppUser } from "@/lib/types";

type Option = Pick<AppUser, "username" | "full_name" | "job_title" | "department">;

export function LoginForm({ managers, employees }: { managers: Option[]; employees: Option[] }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  const label = (u: Option) => `${u.full_name}${u.job_title ? ` — ${u.job_title}` : ""}`;

  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="username" className="block text-sm font-medium text-slate-700">
          Who are you?
        </label>
        <select
          id="username"
          name="username"
          required
          defaultValue={state.username ?? ""}
          className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
        <label htmlFor="pin" className="block text-sm font-medium text-slate-700">
          PIN
        </label>
        <input
          id="pin"
          name="pin"
          type="password"
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          autoComplete="current-password"
          required
          placeholder="••••"
          className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tracking-widest text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
      </div>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
