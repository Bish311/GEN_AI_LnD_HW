import { approveReview } from "@/features/reviewer/approve-review";
import { handleRoute, readJson } from "@/lib/http";
import { requireObjectId, requireText } from "@/lib/validate";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return handleRoute(async () => {
    const id = requireObjectId((await params).id, "id");
    const body = await readJson(request);
    const finalFeedback = requireText(body.finalFeedback, "finalFeedback", 20_000);
    return Response.json(await approveReview(id, finalFeedback));
  });
}
