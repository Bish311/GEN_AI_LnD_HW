import { ModelText } from "@/components/model-text";
import { formatSavedDate } from "@/lib/format";
import type { SavedPlan } from "../types";

export function SavedPlans({ plans, loaded }: { plans: SavedPlan[]; loaded: boolean }) {
  if (!loaded && plans.length === 0) return null;

  return (
    <section aria-labelledby="saved-heading" className="panel p-4 md:p-5">
      <h2 id="saved-heading" className="text-lg font-semibold">
        Saved plans
      </h2>
      {plans.length === 0 && (
        <p className="mt-1 text-sm text-muted-foreground">
          No saved plans yet. A plan is kept here once you confirm it.
        </p>
      )}
      <ul className="mt-2 divide-y">
        {plans.map((plan) => (
          <li key={plan._id} className="py-3">
            <details>
              <summary className="ml-4 cursor-pointer rounded-md [list-style-position:outside]">
                <span className="font-medium">{plan.title}</span>
                <span className="block text-sm text-muted-foreground">
                  Saved {formatSavedDate(plan.createdAt)}
                </span>
              </summary>
              <div className="mt-4 mb-2 ml-4">
                <ModelText text={plan.generatedPlan} />
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
