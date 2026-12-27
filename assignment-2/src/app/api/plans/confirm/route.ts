import { confirmPlan } from "@/features/study-plan/planner-service";
import { handleRoute, readJson } from "@/lib/http";

export async function POST(request: Request) {
  return handleRoute(async () => {
    const plan = await confirmPlan(await readJson(request));
    return Response.json(plan, { status: 201 });
  });
}
