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
import { LoadStatus, messageOf, RequestStatus, useRequest } from "@/components/request-status";
import { SplitPage, summaryStyle } from "@/components/split-page";
import { ApiError, requestJson } from "@/lib/api-client";
import { formatDay } from "@/lib/format";
import { mergeById } from "@/lib/merge-by-id";
import type { Goal, PlanPreview, SavedPlan } from "../types";
import { GoalForm, type GoalValues } from "./goal-form";
import { PlanDraft } from "./plan-draft";
import { SavedPlans } from "./saved-plans";

type Area = "goal" | "draft";

const quiet = { message: "", error: "" };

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
  const [attempt, setAttempt] = useState(0);
  const request = useRequest();
  const [area, setArea] = useState<Area>("goal");
  const goalStatus = useRef<HTMLDivElement>(null);
  const draftHeading = useRef<HTMLHeadingElement>(null);
  const goal = goals.find((item) => item._id === goalId);
  const busy = loading || request.busy;
  const loaded = !loading && !loadError;

  useEffect(() => {
    Promise.all([requestJson<Goal[]>("/api/goals"), requestJson<SavedPlan[]>("/api/plans")])
      .then(([loadedGoals, loadedPlans]) => {
        setGoals((current) => mergeById(current, loadedGoals));
        setPlans((current) => mergeById(current, loadedPlans));
        setGoalId((current) => current || (loadedGoals[0]?._id ?? ""));
      })
      .catch((caught: unknown) => setLoadError(messageOf(caught)))
      .finally(() => setLoading(false));
  }, [attempt]);

  const goalSaved = area === "goal" && request.message === "Goal saved.";

  useEffect(() => {
    // After the render, so the picker that appears above cannot push the message off screen.
    if (goalSaved) goalStatus.current?.focus();
  }, [goalSaved]);

  function retry() {
    // The button unmounts, so focus moves to the page heading first.
    document.getElementById("study-plan-heading")?.focus();
    setLoading(true);
    setLoadError("");
    setAttempt(attempt + 1);
  }

  // Both forms share one lock; the area says which of them shows the status.
  function run(target: Area, progress: string, done: string, work: () => Promise<void>) {
    request.run(progress, done, () => {
      setArea(target);
      return work();
    });
  }

  function statusFor(target: Area) {
    return area === target ? request : quiet;
  }

  function chooseGoal(id: string) {
    setGoalId(id);
    setPreview(undefined);
    request.reset();
  }

  function saveGoal(values: GoalValues) {
    run("goal", "Saving the goal…", "Goal saved.", async () => {
      const url = goal ? `/api/goals/${goal._id}` : "/api/goals";
      const saved = await requestJson<Goal>(url, goal ? "PATCH" : "POST", values);
      // A load can finish while this save waits, so both cases start from the current list.
      setGoals((current) => {
        if (!goal) return mergeById([saved], current);
        return current.with(current.findIndex((item) => item._id === saved._id), saved);
      });
      setGoalId(saved._id);
      setPreview(undefined);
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
        setPlans((current) => mergeById([saved], current));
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

  const side = (
    <section aria-labelledby="goal-heading" className="panel p-4 md:p-5 flex flex-col gap-3">
      <h2 id="goal-heading" className="font-semibold">
        Goal
      </h2>
      {goals.length > 0 && (
        <>
          <Label htmlFor="goal-picker" className="sr-only">
            Saved goals
          </Label>
          <Select value={goal?._id ?? null} onValueChange={(id) => chooseGoal(id ?? "")} disabled={busy}>
            <SelectTrigger id="goal-picker">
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
        </>
      )}
      {goal && (
        <div className="text-sm wrap-anywhere text-muted-foreground">
          <p>Topics: {goal.topics.join(", ")}</p>
          <p>
            {goal.hoursPerDay} {goal.hoursPerDay === 1 ? "hour" : "hours"} a day, {goal.proficiency}
          </p>
        </div>
      )}
      {goals.length > 0 && (
        <Button
          variant="outline"
          className="h-10 self-start px-4"
          disabled={busy || !goal}
          focusableWhenDisabled
          onClick={() => chooseGoal("")}
        >
          New goal
        </Button>
      )}
      <details open={loaded && !goal}>
        <summary className={summaryStyle}>{goal ? "Edit goal" : "Goal details"}</summary>
        <GoalForm
          key={goal ? `${goal._id} ${goal.updatedAt}` : "new"}
          goal={goal}
          busy={busy}
          onSave={saveGoal}
        />
      </details>
      {/* Outside the form, which remounts after a save and would swallow the announcement. */}
      <div ref={goalStatus} tabIndex={-1} className="flex flex-col gap-2 rounded-md has-[[role=status]:empty]:not-has-[[role=alert]]:absolute">
        <RequestStatus {...statusFor("goal")} />
      </div>
    </section>
  );

  return (
    <SplitPage headingId="study-plan-heading" title="Study plan" side={side}>
      <LoadStatus
        className="panel p-4 md:p-5"
        loading={loading}
        loadingText="Loading goals and plans…"
        loadedText="Goals and plans loaded."
        error={loadError}
        onRetry={retry}
      />
      <PlanDraft
        preview={preview}
        hasGoal={goal !== undefined}
        loaded={loaded}
        busy={busy}
        status={statusFor("draft")}
        headingRef={draftHeading}
        onPreview={requestPreview}
        onConfirm={confirmPreview}
      />
      <SavedPlans plans={plans} loaded={loaded} />
    </SplitPage>
  );
}
