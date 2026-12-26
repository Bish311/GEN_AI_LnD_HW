import { parseNewGoal } from "@/features/study-plan/goal-input";
import { StudyGoal } from "@/features/study-plan/study-goal";
import { connectDb } from "@/lib/db";
import { handleRoute, readJson } from "@/lib/http";

export async function GET() {
  return handleRoute(async () => {
    await connectDb();
    return Response.json(await StudyGoal.find().sort({ createdAt: -1, _id: -1 }));
  });
}

export async function POST(request: Request) {
  return handleRoute(async () => {
    const goal = parseNewGoal(await readJson(request));
    await connectDb();
    return Response.json(await StudyGoal.create(goal), { status: 201 });
  });
}
