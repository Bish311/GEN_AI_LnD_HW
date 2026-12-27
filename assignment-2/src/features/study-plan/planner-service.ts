import { connectDb } from "@/lib/db";
import { HttpError, UpstreamError } from "@/lib/errors";
import { generateText } from "@/lib/llm";
import { requireObjectId, requireText } from "@/lib/validate";
import { requireDate } from "./goal-input";
import { planWindow } from "./plan-window";
import { buildPlannerMessages } from "./planner-prompt";
import { StudyGoal } from "./study-goal";
import { StudyPlan } from "./study-plan";
import type { PlanPreview } from "./types";

const maxPlanLength = 50_000;

async function findGoal(goalId: string) {
  await connectDb();
  const goal = await StudyGoal.findById(goalId);
  if (!goal) throw new HttpError(404, "Goal not found");
  return goal;
}

export async function previewPlan(body: Record<string, unknown>): Promise<PlanPreview> {
  const goalId = requireObjectId(body.goalId, "goalId");
  const goal = await findGoal(goalId);
  const window = planWindow(goal.deadline, goal.hoursPerDay, new Date());
  // Read before the model call, so an edit made meanwhile makes this draft stale.
  const goalVersion = goal.updatedAt.toISOString();
  const generatedPlan = await generateText(buildPlannerMessages(goal, window));
  if (generatedPlan.length > maxPlanLength) throw new UpstreamError("Model plan is too long");
  return { goalId, ...window, goalVersion, generatedPlan };
}

export async function confirmPlan(body: Record<string, unknown>) {
  const goalId = requireObjectId(body.goalId, "goalId");
  const goalVersion = requireDate(body.goalVersion, "goalVersion").toISOString();
  const generatedPlan = requireText(body.generatedPlan, "generatedPlan", maxPlanLength);
  const goal = await findGoal(goalId);
  if (goalVersion !== goal.updatedAt.toISOString()) {
    throw new HttpError(409, "Goal changed. Preview again.");
  }
  planWindow(goal.deadline, goal.hoursPerDay, new Date());
  const title = `AI Study Plan: ${goal.subject}`.slice(0, 120);
  return StudyPlan.create({ goalId, title, generatedPlan, source: "ai" });
}
