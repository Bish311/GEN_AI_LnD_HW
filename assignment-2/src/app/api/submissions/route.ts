import { Rubric } from "@/features/reviewer/rubric";
import { Submission } from "@/features/reviewer/submission";
import { connectDb } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { handleRoute, readJson } from "@/lib/http";
import { requireObjectId, requireText } from "@/lib/validate";

// Not trimmed: indentation is part of the code.
function optionalCode(value: unknown): string {
  if (value === undefined) return "";
  if (typeof value !== "string") throw new HttpError(400, "codeExcerpt must be a string");
  if (value.length > 20_000) {
    throw new HttpError(400, "codeExcerpt must be at most 20000 characters");
  }
  return value.trim() ? value : "";
}

export async function GET() {
  return handleRoute(async () => {
    await connectDb();
    return Response.json(await Submission.find().sort({ createdAt: -1, _id: -1 }));
  });
}

export async function POST(request: Request) {
  return handleRoute(async () => {
    const body = await readJson(request);
    const rubricId = requireObjectId(body.rubricId, "rubricId");
    const projectName = requireText(body.projectName, "projectName", 120);
    const summary = requireText(body.summary, "summary", 5000);
    const codeExcerpt = optionalCode(body.codeExcerpt);
    await connectDb();
    if (!(await Rubric.exists({ _id: rubricId }))) throw new HttpError(404, "Rubric not found");
    const submission = await Submission.create({ rubricId, projectName, summary, codeExcerpt });
    return Response.json(submission, { status: 201 });
  });
}
