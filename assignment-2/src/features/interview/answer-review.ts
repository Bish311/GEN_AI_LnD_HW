import mongoose from "mongoose";

const answerReviewSchema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true },
    question: { type: String, required: true, maxlength: 1000 },
    answer: { type: String, required: true, maxlength: 5000 },
    feedback: { type: String, required: true, maxlength: 20_000 },
  },
  { timestamps: true },
);

// Dev-server reloads compile the model again.
export const AnswerReview = mongoose.model("AnswerReview", answerReviewSchema, undefined, {
  overwriteModels: true,
});
