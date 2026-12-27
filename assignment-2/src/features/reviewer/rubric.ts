import mongoose from "mongoose";

const criterionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    description: { type: String, required: true, maxlength: 500 },
  },
  { _id: false },
);

const rubricSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, maxlength: 120 },
    assignmentInstructions: { type: String, required: true, maxlength: 5000 },
    criteria: {
      type: [criterionSchema],
      validate: (criteria: unknown[]) => criteria.length >= 1 && criteria.length <= 10,
    },
  },
  { timestamps: true },
);

// Dev-server reloads compile the model again.
export const Rubric = mongoose.model("Rubric", rubricSchema, undefined, { overwriteModels: true });
