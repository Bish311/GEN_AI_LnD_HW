import { Rubric } from "@/features/reviewer/rubric";
import type { Criterion } from "@/features/reviewer/types";
import { connectDb } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { handleRoute, readJson } from "@/lib/http";
import { requireText } from "@/lib/validate";

function requireCriteria(value: unknown): Criterion[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 10) {
    throw new HttpError(400, "criteria must be a list of 1 to 10 items");
  }
  const criteria: Criterion[] = [];
  for (const item of value) {
    criteria.push({
      name: requireText(item?.name, "Each criterion name", 80),
      description: requireText(item?.description, "Each criterion description", 500),
    });
  }
  return criteria;
}

export async function GET() {
  return handleRoute(async () => {
    await connectDb();
    return Response.json(await Rubric.find().sort({ createdAt: -1, _id: -1 }));
  });
}

export async function POST(request: Request) {
  return handleRoute(async () => {
    const body = await readJson(request);
    const title = requireText(body.title, "title", 120);
    const assignmentInstructions = requireText(
      body.assignmentInstructions,
      "assignmentInstructions",
      5000,
    );
    const criteria = requireCriteria(body.criteria);
    await connectDb();
    const rubric = await Rubric.create({ title, assignmentInstructions, criteria });
    return Response.json(rubric, { status: 201 });
  });
}
