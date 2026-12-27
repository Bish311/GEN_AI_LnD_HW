import { requireOpenSubmission } from "@/features/reviewer/approve-review";
import { Review } from "@/features/reviewer/review";
import { buildReviewerMessages } from "@/features/reviewer/reviewer-prompt";
import { Rubric } from "@/features/reviewer/rubric";
import { Submission } from "@/features/reviewer/submission";
import { connectDb } from "@/lib/db";
import { HttpError, UpstreamError } from "@/lib/errors";
import { handleRoute } from "@/lib/http";
import { generateText } from "@/lib/llm";
import { requireObjectId } from "@/lib/validate";

type Context = { params: Promise<{ id: string }> };

async function findSubmission({ params }: Context) {
  const id = requireObjectId((await params).id, "id");
  await connectDb();
  const submission = await Submission.findById(id);
  if (!submission) throw new HttpError(404, "Submission not found");
  return submission;
}

export async function GET(_request: Request, context: Context) {
  return handleRoute(async () => {
    const { _id } = await findSubmission(context);
    return Response.json(await Review.find({ submissionId: _id }).sort({ createdAt: -1, _id: -1 }));
  });
}

export async function POST(_request: Request, context: Context) {
  return handleRoute(async () => {
    const submission = await findSubmission(context);
    await requireOpenSubmission(submission._id);
    const rubric = await Rubric.findById(submission.rubricId);
    if (!rubric) throw new HttpError(404, "Rubric not found");
    const draftFeedback = await generateText(buildReviewerMessages(rubric, submission));
    if (draftFeedback.length > 20_000) throw new UpstreamError("Model reply is too long");
    // shortcut: an approval between this check and the write leaves a draft nobody can approve.
    await requireOpenSubmission(submission._id);
    const review = await Review.create({ submissionId: submission._id, draftFeedback });
    return Response.json(review, { status: 201 });
  });
}
