import { describe, expect, it, vi } from "vitest";
import { Review } from "@/features/reviewer/review";
import { Submission } from "@/features/reviewer/submission";
import { generateText } from "@/lib/llm";
import { useTestDatabase } from "../../../../test/mongo";
import { POST as generate } from "../submissions/[id]/reviews/route";
import { PATCH as approve } from "./[id]/approve/route";

vi.mock("@/lib/llm", () => ({ generateText: vi.fn() }));

useTestDatabase();

const unknownId = "507f1f77bcf86cd799439011";

async function createDraft(submissionChanges = {}) {
  const submission = await Submission.create({
    rubricId: unknownId,
    projectName: "Bish1 notes",
    summary: "Saves notes.",
    ...submissionChanges,
  });
  const review = await Review.create({
    submissionId: submission._id,
    draftFeedback: "Model draft",
  });
  return { submission, review };
}

async function send(id: string, body: unknown = { finalFeedback: "Instructor text" }) {
  const request = new Request("http://localhost/api/reviews", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  const response = await approve(request, { params: Promise.resolve({ id }) });
  return { status: response.status, body: await response.json() };
}

async function statusOf(submissionId: string) {
  return (await Submission.findById(submissionId))?.status;
}

describe("PATCH /api/reviews/:id/approve", () => {
  it("stores the final text apart from the draft and marks the submission", async () => {
    const { submission, review } = await createDraft();

    const { status, body } = await send(review.id);

    expect(status).toBe(200);
    expect(body).toMatchObject({
      status: "approved",
      draftFeedback: "Model draft",
      finalFeedback: "Instructor text",
    });
    expect((await Review.findById(review.id))?.draftFeedback).toBe("Model draft");
    expect(await statusOf(submission.id)).toBe("reviewed");
  });

  it("refuses a second approval and keeps the first text", async () => {
    const { review } = await createDraft();
    await send(review.id);

    const second = await send(review.id, { finalFeedback: "Changed" });

    expect(second.status).toBe(409);
    expect((await Review.findById(review.id))?.finalFeedback).toBe("Instructor text");
  });

  it("lets exactly one of two approvals at once through", async () => {
    const { review } = await createDraft();

    const [first, second] = await Promise.all([send(review.id), send(review.id)]);

    expect([first.status, second.status]).toEqual(expect.arrayContaining([200, 409]));
  });

  it("approves only one of two drafts approved at once", async () => {
    const { submission, review } = await createDraft();
    const other = await Review.create({ submissionId: submission._id, draftFeedback: "Other" });

    const [first, second] = await Promise.all([send(review.id), send(other.id)]);

    expect([first.status, second.status]).toEqual(expect.arrayContaining([200, 409]));
    expect(await Review.countDocuments({ status: "approved" })).toBe(1);
  });

  it("repairs a submission left pending behind an approved review", async () => {
    const { submission, review } = await createDraft();
    await review.updateOne({ status: "approved", finalFeedback: "Earlier text" });

    expect((await send(review.id)).status).toBe(409);
    expect(await statusOf(submission.id)).toBe("reviewed");
    expect((await Review.findById(review.id))?.finalFeedback).toBe("Earlier text");
  });

  it("repairs the submission when another draft is the approved one", async () => {
    const { submission, review } = await createDraft();
    const other = await Review.create({ submissionId: submission._id, draftFeedback: "Other" });
    await review.updateOne({ status: "approved", finalFeedback: "Earlier text" });

    expect((await send(other.id)).status).toBe(409);
    expect(await statusOf(submission.id)).toBe("reviewed");
    expect((await Review.findById(other.id))?.status).toBe("draft");
  });

  it("ignores every body field except the final text", async () => {
    const { submission, review } = await createDraft();
    const body = {
      finalFeedback: "Instructor text",
      status: "draft",
      draftFeedback: "Replaced",
      submissionId: unknownId,
      _id: unknownId,
    };

    expect((await send(review.id, body)).status).toBe(200);
    expect((await Review.findById(review.id))?.toObject()).toMatchObject({
      status: "approved",
      draftFeedback: "Model draft",
      submissionId: submission._id,
    });
  });

  it("refuses another draft of a reviewed submission, and a new draft", async () => {
    const { submission, review } = await createDraft({ status: "reviewed" });

    expect((await send(review.id)).status).toBe(409);
    expect((await Review.findById(review.id))?.status).toBe("draft");

    const request = new Request("http://localhost/api", { method: "POST" });
    const params = Promise.resolve({ id: submission.id });
    expect((await generate(request, { params })).status).toBe(409);
    expect(vi.mocked(generateText)).not.toHaveBeenCalled();
  });

  it.each([
    ["abc", 400],
    [unknownId, 404],
  ])("answers review ID %s with %i", async (id, status) => {
    expect((await send(id)).status).toBe(status);
  });

  it.each([{}, { finalFeedback: "  " }, { finalFeedback: "a".repeat(20_001) }])(
    "rejects a bad final text %#",
    async (body) => {
      const { review } = await createDraft();

      expect((await send(review.id, body)).status).toBe(400);
      expect((await Review.findById(review.id))?.status).toBe("draft");
    },
  );
});
