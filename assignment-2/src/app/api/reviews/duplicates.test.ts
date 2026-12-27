import mongoose from "mongoose";
import { expect, it } from "vitest";
import { useTestDatabase } from "../../../../test/mongo";

useTestDatabase();

// Its own file: the duplicates must be stored before the models are first compiled.
it("approves nothing until the one-approval index is built, then approves", async () => {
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

  const params = { params: Promise.resolve({ id: draft.id }) };

  const refused = await PATCH(request.clone(), params);

  expect(refused.status).toBe(500);
  expect((await Review.findById(draft._id))?.status).toBe("draft");

  await reviews.deleteOne({ draftFeedback: "Two" });
  const retried = await PATCH(request, params);

  expect(retried.status).toBe(200);
  expect(await reviews.indexes()).toContainEqual(expect.objectContaining({ unique: true }));
});
