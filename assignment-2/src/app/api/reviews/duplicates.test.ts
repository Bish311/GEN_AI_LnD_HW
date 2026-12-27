import mongoose from "mongoose";
import { expect, it } from "vitest";
import { useTestDatabase } from "../../../../test/mongo";

useTestDatabase();

// Its own file: the duplicates must be stored before the models are first compiled.
it("approves nothing while the one-approval index cannot be built", async () => {
  const submissionId = new mongoose.Types.ObjectId();
  const reviews = mongoose.connection.collection("reviews");
  await reviews.insertMany([
    { submissionId, status: "approved", draftFeedback: "One" },
    { submissionId, status: "approved", draftFeedback: "Two" },
  ]);
  const { PATCH } = await import("./[id]/approve/route");
  const { Review } = await import("@/features/reviewer/review");
  const { Submission } = await import("@/features/reviewer/submission");
  const submission = await Submission.create({
    rubricId: new mongoose.Types.ObjectId(),
    projectName: "Bish1 notes",
    summary: "Saves notes.",
  });
  const draft = await Review.create({ submissionId: submission._id, draftFeedback: "Draft" });
  const request = new Request("http://localhost/api/reviews", {
    method: "PATCH",
    body: JSON.stringify({ finalFeedback: "Instructor text" }),
  });

  const response = await PATCH(request, { params: Promise.resolve({ id: draft.id }) });

  expect(response.status).toBe(500);
  expect((await Review.findById(draft._id))?.status).toBe("draft");
});
