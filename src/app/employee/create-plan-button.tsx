"use client";

import { useActionState } from "react";
import { createGrowthPlan, type PlanState } from "@/app/actions/ai";
import { Spinner } from "@/components/ai/parts";

export function CreatePlanButton({ label }: { label: string }) {
  const [state, action, pending] = useActionState<PlanState>(createGrowthPlan, {});
  return (
    <form action={action}>
      <button
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-xl bg-glacier-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-glacier-700 focus:outline-none focus:ring-4 focus:ring-glacier-500/25 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending && <Spinner />}
        {pending ? "Reading your reviews…" : label}
      </button>
      {state.error && !pending && (
        <p role="alert" className="mt-3 max-w-md rounded-xl bg-score-1/10 px-4 py-3 text-sm text-score-1">
          {state.error}
        </p>
      )}
    </form>
  );
}
