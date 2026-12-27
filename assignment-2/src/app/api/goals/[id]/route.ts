import { parseGoalChanges } from "@/features/study-plan/goal-input";
import { StudyGoal } from "@/features/study-plan/study-goal";
import { connectDb } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { handleRoute, readJson } from "@/lib/http";
import { requireObjectId } from "@/lib/validate";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleRoute(async () => {
    const id = requireObjectId((await params).id, "id");
    const changes = parseGoalChanges(await readJson(request));
    await connectDb();
    const goal = await StudyGoal.findById(id);
    if (!goal) throw new HttpError(404, "Goal not found");
    goal.set(changes);
    // updatedAt is the goal version, so it must move even within one millisecond.
    goal.updatedAt = new Date(Math.max(Date.now(), goal.updatedAt.getTime() + 1));
    await goal.save({ timestamps: false });
    return Response.json(goal);
  });
}
