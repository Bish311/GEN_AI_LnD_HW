import { StudyPlan } from "@/features/study-plan/study-plan";
import { connectDb } from "@/lib/db";
import { handleRoute } from "@/lib/http";

export async function GET() {
  return handleRoute(async () => {
    await connectDb();
    return Response.json(await StudyPlan.find().sort({ createdAt: -1, _id: -1 }));
  });
}
