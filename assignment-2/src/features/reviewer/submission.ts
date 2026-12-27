import mongoose from "mongoose";
import { submissionStatuses } from "./types";

const submissionSchema = new mongoose.Schema(
  {
    rubricId: { type: mongoose.Schema.Types.ObjectId, ref: "Rubric", required: true },
    projectName: { type: String, required: true, maxlength: 120 },
    summary: { type: String, required: true, maxlength: 5000 },
    codeExcerpt: { type: String, default: "", maxlength: 20_000 },
    status: { type: String, required: true, enum: submissionStatuses, default: "pending" },
  },
  { timestamps: true },
);

// Dev-server reloads compile the model again.
export const Submission = mongoose.model("Submission", submissionSchema, undefined, {
  overwriteModels: true,
});
