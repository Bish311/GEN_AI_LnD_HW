import mongoose from "mongoose";

const studyPlanSchema = new mongoose.Schema(
  {
    goalId: { type: mongoose.Schema.Types.ObjectId, ref: "StudyGoal", required: true },
    title: { type: String, required: true, maxlength: 120 },
    generatedPlan: { type: String, required: true, maxlength: 50_000 },
    source: { type: String, required: true, enum: ["manual", "ai"] as const },
  },
  { timestamps: true },
);

// Dev-server reloads compile the model again.
export const StudyPlan = mongoose.model("StudyPlan", studyPlanSchema, undefined, {
  overwriteModels: true,
});
