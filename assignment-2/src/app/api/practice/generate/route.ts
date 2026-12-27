import { generatePracticeSet } from "@/features/interview/interview-service";
import { handleRoute, readJson } from "@/lib/http";

export async function POST(request: Request) {
  return handleRoute(async () => {
    const practiceSet = await generatePracticeSet(await readJson(request));
    return Response.json(practiceSet, { status: 201 });
  });
}
