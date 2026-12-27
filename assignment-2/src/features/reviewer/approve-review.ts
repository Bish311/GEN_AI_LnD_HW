import mongoose from "mongoose";
import { connectDb } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { Review } from "./review";
import { Submission } from "./submission";

const duplicateKey = 11000;

function markReviewed(submissionId: unknown) {
  return Submission.updateOne({ _id: submissionId }, { status: "reviewed" });
}

export async function approveReview(id: string, finalFeedback: string) {
  await connectDb();
  const review = await Review.findById(id);
  if (!review) throw new HttpError(404, "Review not found");
  if (review.status === "approved") {
    // Finishes an approval that stopped before the submission was updated.
    await markReviewed(review.submissionId);
    throw new HttpError(409, "This review is already approved");
  }
  const submission = await Submission.findById(review.submissionId);
  if (!submission) throw new HttpError(404, "Submission not found");
  if (submission.status === "reviewed") {
    throw new HttpError(409, "This submission is already reviewed");
  }
  let approved;
  try {
    approved = await Review.findOneAndUpdate(
      { _id: id, status: "draft" },
      { status: "approved", finalFeedback },
      { returnDocument: "after", runValidators: true },
    );
  } catch (error) {
    const otherDraftWon =
      error instanceof mongoose.mongo.MongoServerError && error.code === duplicateKey;
    if (!otherDraftWon) throw error;
    await markReviewed(review.submissionId);
    throw new HttpError(409, "This submission is already reviewed");
  }
  if (!approved) throw new HttpError(409, "This review is already approved");
  await markReviewed(review.submissionId);
  return approved;
}
