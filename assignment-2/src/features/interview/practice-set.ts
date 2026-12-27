import mongoose from "mongoose";

const practiceSetSchema = new mongoose.Schema(
  {
    profileId: { type: mongoose.Schema.Types.ObjectId, ref: "InterviewProfile", required: true },
    questionsText: { type: String, required: true, maxlength: 20_000 },
  },
  { timestamps: true },
);

// Dev-server reloads compile the model again.
export const PracticeSet = mongoose.model("PracticeSet", practiceSetSchema, undefined, {
  overwriteModels: true,
});
