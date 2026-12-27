import mongoose from "mongoose";
import { experienceLevels } from "./types";

const interviewProfileSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, maxlength: 120 },
    experienceLevel: { type: String, required: true, enum: experienceLevels },
    topics: {
      type: [String],
      required: true,
      validate: (topics: string[]) => topics.length > 0,
    },
  },
  { timestamps: true },
);

// Dev-server reloads compile the model again.
export const InterviewProfile = mongoose.model(
  "InterviewProfile",
  interviewProfileSchema,
  undefined,
  { overwriteModels: true },
);
