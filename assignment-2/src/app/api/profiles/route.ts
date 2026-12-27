import { InterviewProfile } from "@/features/interview/interview-profile";
import { experienceLevels } from "@/features/interview/types";
import { connectDb } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { handleRoute, readJson } from "@/lib/http";
import { requireText, requireTextList } from "@/lib/validate";

export async function GET() {
  return handleRoute(async () => {
    await connectDb();
    return Response.json(await InterviewProfile.find().sort({ createdAt: -1, _id: -1 }));
  });
}

export async function POST(request: Request) {
  return handleRoute(async () => {
    const body = await readJson(request);
    const role = requireText(body.role, "role", 120);
    const experienceLevel = experienceLevels.find((level) => level === body.experienceLevel);
    if (!experienceLevel) {
      throw new HttpError(400, `experienceLevel must be one of ${experienceLevels.join(", ")}`);
    }
    const topics = requireTextList(body.topics, "topics", 10, 60);
    await connectDb();
    const profile = await InterviewProfile.create({ role, experienceLevel, topics });
    return Response.json(profile, { status: 201 });
  });
}
