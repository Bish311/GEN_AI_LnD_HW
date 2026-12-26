import mongoose from "mongoose";

export const proficiencies = ["Beginner", "Intermediate", "Advanced"] as const;
export const goalStatuses = ["active", "completed"] as const;

const studyGoalSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, maxlength: 120 },
    topics: { type: [String], required: true },
    deadline: { type: Date, required: true },
    hoursPerDay: { type: Number, required: true, min: 0.5, max: 24 },
    proficiency: { type: String, required: true, enum: proficiencies },
    status: { type: String, required: true, enum: goalStatuses, default: "active" },
  },
  { timestamps: true },
);

// Dev-server reloads compile the model again.
export const StudyGoal = mongoose.model("StudyGoal", studyGoalSchema, undefined, {
  overwriteModels: true,
});
