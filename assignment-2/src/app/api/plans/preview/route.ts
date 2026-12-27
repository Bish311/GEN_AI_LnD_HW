import { previewPlan } from "@/features/study-plan/planner-service";
import { handleRoute, readJson } from "@/lib/http";

export async function POST(request: Request) {
  return handleRoute(async () => Response.json(await previewPlan(await readJson(request))));
}
