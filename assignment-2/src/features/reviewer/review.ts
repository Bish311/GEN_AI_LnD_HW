import mongoose from "mongoose";
import { reviewStatuses } from "./types";

const reviewSchema = new mongoose.Schema(
  {
    submissionId: { type: mongoose.Schema.Types.ObjectId, ref: "Submission", required: true },
    draftFeedback: { type: String, required: true, maxlength: 20_000 },
    finalFeedback: { type: String, maxlength: 20_000 },
    status: { type: String, required: true, enum: reviewStatuses, default: "draft" },
  },
  { timestamps: true },
);

// The database refuses a second approved review, even from two requests at once.
reviewSchema.index(
  { submissionId: 1 },
  { unique: true, partialFilterExpression: { status: "approved" } },
);

// Dev-server reloads compile the model again.
export const Review = mongoose.model("Review", reviewSchema, undefined, { overwriteModels: true });
