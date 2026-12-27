import { AnswerReview } from "@/features/interview/answer-review";
import { findProfile } from "@/features/interview/interview-service";
import { handleRoute } from "@/lib/http";
import { requireObjectId } from "@/lib/validate";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleRoute(async () => {
    const profileId = requireObjectId((await params).id, "id");
    await findProfile(profileId);
    return Response.json(await AnswerReview.find({ profileId }).sort({ createdAt: -1, _id: -1 }));
  });
}
