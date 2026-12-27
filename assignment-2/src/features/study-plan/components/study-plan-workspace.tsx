"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { messageOf, RequestStatus } from "@/features/interview/components/request-status";
import { ApiError, requestJson } from "@/lib/api-client";
import { formatDay } from "@/lib/format";
import type { Goal, PlanPreview, SavedPlan } from "../types";
import { GoalForm, type GoalValues } from "./goal-form";
import { PlanDraft } from "./plan-draft";
import { SavedPlans } from "./saved-plans";

type Area = "goal" | "draft";

const idle = { area: "goal" as Area, busy: false, message: "", error: "" };

// Scrolls only as far as needed, so the message under the heading stays on screen.
function focusHeading(heading: HTMLHeadingElement | null) {
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView({ block: "nearest" });
}

function goalName(goal: Goal): string {
  return `${goal.subject}, due ${formatDay(goal.deadline)}`;
}

export function StudyPlanWorkspace() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [plans, setPlans] = useState<SavedPlan[]>([]);
  const [goalId, setGoalId] = useState("");
  const [preview, setPreview] = useState<PlanPreview>();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [request, setRequest] = useState(idle);
  const running = useRef(false);
  const goalHeading = useRef<HTMLHeadingElement>(null);
  const draftHeading = useRef<HTMLHeadingElement>(null);
  const goal = goals.find((item) => item._id === goalId);
  const busy = loading || request.busy;

  useEffect(() => {
    Promise.all([requestJson<Goal[]>("/api/goals"), requestJson<SavedPlan[]>("/api/plans")])
      .then(([loadedGoals, loadedPlans]) => {
        setGoals(loadedGoals);
        setPlans(loadedPlans);
        setGoalId(loadedGoals[0]?._id ?? "");
      })
      .catch((caught: unknown) => setLoadError(messageOf(caught)))
      .finally(() => setLoading(false));
  }, []);

  // State updates land after a re-render, so only the ref can stop a double-click.
  async function run(area: Area, progress: string, done: string, work: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setRequest({ area, busy: true, message: progress, error: "" });
    try {
      await work();
      setRequest({ area, busy: false, message: done, error: "" });
    } catch (caught) {
      setRequest({ area, busy: false, message: "", error: messageOf(caught) });
    } finally {
      running.current = false;
    }
  }

  function statusFor(area: Area) {
    return request.area === area ? request : idle;
  }

  function chooseGoal(id: string) {
    setGoalId(id);
    setPreview(undefined);
    setRequest(idle);
  }

  function saveGoal(values: GoalValues) {
    run("goal", "Saving the goal…", "Goal saved.", async () => {
      const url = goal ? `/api/goals/${goal._id}` : "/api/goals";
      const saved = await requestJson<Goal>(url, goal ? "PATCH" : "POST", values);
      setGoals(goal ? goals.with(goals.indexOf(goal), saved) : [saved, ...goals]);
      setGoalId(saved._id);
      setPreview(undefined);
      focusHeading(goalHeading.current);
    });
  }

  function requestPreview() {
    const progress = "Writing the plan. This can take a minute.";
    run("draft", progress, "Draft ready. It is not saved yet.", async () => {
      setPreview(await requestJson<PlanPreview>("/api/plans/preview", "POST", { goalId }));
    });
  }

  function confirmPreview(draft: PlanPreview) {
    run("draft", "Saving the plan…", "Plan saved.", async () => {
      const { goalVersion, generatedPlan } = draft;
      try {
        const body = { goalId: draft.goalId, goalVersion, generatedPlan };
        const saved = await requestJson<SavedPlan>("/api/plans/confirm", "POST", body);
        setPlans([saved, ...plans]);
        setPreview(undefined);
        focusHeading(draftHeading.current);
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 409) {
          setPreview(undefined);
          focusHeading(draftHeading.current);
          // A failed refresh must not replace the message about the stale draft.
          await requestJson<Goal[]>("/api/goals")
            .then(setGoals)
            .catch(() => undefined);
        }
        throw caught;
      }
    });
  }

  return (
    <div className="mt-4 flex flex-col gap-4">
      <RequestStatus
        message={loading ? "Loading goals and plans…" : loadError ? "" : "Goals and plans loaded."}
        error={loadError}
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <section aria-labelledby="goal-heading" className="rounded-md border bg-card p-4">
          <h2
            ref={goalHeading}
            tabIndex={-1}
            id="goal-heading"
            className="rounded-md text-lg font-semibold focus-visible:outline-2 focus-visible:outline-ring"
          >
            Goal
          </h2>
          {goals.length > 0 && (
            <div className="mt-3 flex flex-col gap-2">
              <Label htmlFor="goal-picker">Saved goals</Label>
              <Select
                value={goal?._id ?? null}
                onValueChange={(id) => chooseGoal(id ?? "")}
                disabled={busy}
              >
                <SelectTrigger id="goal-picker" className="w-full">
                  <SelectValue>{() => (goal ? goalName(goal) : "New goal")}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {goals.map((item) => (
                    <SelectItem key={item._id} value={item._id}>
                      {goalName(item)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                className="self-start"
                disabled={busy || !goal}
                focusableWhenDisabled
                onClick={() => chooseGoal("")}
              >
                New goal
              </Button>
            </div>
          )}
          <GoalForm
            key={goal ? `${goal._id} ${goal.updatedAt}` : "new"}
            goal={goal}
            busy={busy}
            onSave={saveGoal}
          />
          {/* Outside the form, which remounts after a save and would swallow the announcement. */}
          <div className="mt-2 flex flex-col gap-2">
            <RequestStatus {...statusFor("goal")} />
          </div>
        </section>

        <PlanDraft
          preview={preview}
          hasGoal={goal !== undefined}
          busy={busy}
          status={statusFor("draft")}
          headingRef={draftHeading}
          onPreview={requestPreview}
          onConfirm={confirmPreview}
        />
      </div>

      <SavedPlans plans={plans} loaded={!loading && !loadError} />
    </div>
  );
}
