import { formatSavedDate } from "@/lib/format";
import type { Goal, SavedPlan } from "../types";

export function SavedPlans({ plans, goals }: { plans: SavedPlan[]; goals: Goal[] }) {
  return (
    <section aria-labelledby="saved-heading" className="rounded-md border bg-card p-4 md:p-6">
      <h2 id="saved-heading" className="text-lg font-semibold">
        Saved plans
      </h2>
      {plans.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">No saved plans yet.</p>
      ) : (
        <ul className="mt-2 divide-y">
          {plans.map((plan) => (
            <li key={plan._id} className="py-2">
              <details>
                <summary className="cursor-pointer rounded-md py-1 break-words focus-visible:outline-2 focus-visible:outline-ring">
                  {goals.find((goal) => goal._id === plan.goalId)?.subject ?? plan.title}, saved{" "}
                  {formatSavedDate(plan.createdAt)}
                </summary>
                <p className="mt-2 max-w-[70ch] leading-7 break-words whitespace-pre-wrap">
                  {plan.generatedPlan}
                </p>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
