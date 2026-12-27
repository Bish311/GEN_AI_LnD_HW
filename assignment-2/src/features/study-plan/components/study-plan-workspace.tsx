"use client";

import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, requestJson } from "@/lib/api-client";
import { formatDay } from "@/lib/format";
import type { Goal, PlanPreview, SavedPlan } from "../types";
import { GoalForm, type GoalValues } from "./goal-form";
import { PlanDraft } from "./plan-draft";
import { SavedPlans } from "./saved-plans";

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function goalName(goal: Goal): string {
  return `${goal.subject}, due ${formatDay(goal.deadline)}`;
}

export function StudyPlanWorkspace() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [plans, setPlans] = useState<SavedPlan[]>([]);
  const [goalId, setGoalId] = useState("");
  const [preview, setPreview] = useState<PlanPreview>();
  const [progress, setProgress] = useState("Loading goals and plans…");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const running = useRef(false);
  const goal = goals.find((item) => item._id === goalId);
  const busy = progress !== "";

  useEffect(() => {
    Promise.all([requestJson<Goal[]>("/api/goals"), requestJson<SavedPlan[]>("/api/plans")])
      .then(([loadedGoals, loadedPlans]) => {
        setGoals(loadedGoals);
        setPlans(loadedPlans);
        setGoalId(loadedGoals[0]?._id ?? "");
      })
      .catch((caught: unknown) => setError(messageOf(caught)))
      .finally(() => setProgress(""));
  }, []);

  // State updates land after a re-render, so only the ref can stop a double-click.
  async function run(label: string, work: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setProgress(label);
    setNotice("");
    setError("");
    try {
      await work();
    } catch (caught) {
      setError(messageOf(caught));
    } finally {
      running.current = false;
      setProgress("");
    }
  }

  function chooseGoal(id: string) {
    setGoalId(id);
    setPreview(undefined);
    setNotice("");
    setError("");
  }

  function saveGoal(values: GoalValues) {
    run("Saving the goal…", async () => {
      const url = goal ? `/api/goals/${goal._id}` : "/api/goals";
      const saved = await requestJson<Goal>(url, goal ? "PATCH" : "POST", values);
      setGoals(goal ? goals.with(goals.indexOf(goal), saved) : [saved, ...goals]);
      setGoalId(saved._id);
      setPreview(undefined);
      setNotice("Goal saved.");
    });
  }

  function requestPreview() {
    run("Writing the plan. This can take a minute.", async () => {
      setPreview(await requestJson<PlanPreview>("/api/plans/preview", "POST", { goalId }));
    });
  }

  function confirmPreview(draft: PlanPreview) {
    run("Saving the plan…", async () => {
      const { goalVersion, generatedPlan } = draft;
      try {
        const body = { goalId: draft.goalId, goalVersion, generatedPlan };
        const saved = await requestJson<SavedPlan>("/api/plans/confirm", "POST", body);
        setPlans([saved, ...plans]);
        setPreview(undefined);
        setNotice("Plan saved.");
      } catch (caught) {
        if (caught instanceof ApiError && caught.status === 409) {
          setPreview(undefined);
          setGoals(await requestJson<Goal[]>("/api/goals"));
        }
        throw caught;
      }
    });
  }

  return (
    <div className="mt-4 flex flex-col gap-4">
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {progress || notice}
      </p>
      {error && <Alert variant="destructive">{error}</Alert>}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <section aria-labelledby="goal-heading" className="rounded-md border bg-card p-4">
          <h2 id="goal-heading" className="text-lg font-semibold">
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
        </section>

        <PlanDraft
          preview={preview}
          hasGoal={goal !== undefined}
          busy={busy}
          onPreview={requestPreview}
          onConfirm={confirmPreview}
        />
      </div>

      <SavedPlans plans={plans} goals={goals} />
    </div>
  );
}
