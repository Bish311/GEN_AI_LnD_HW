import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true },
  },
  { timestamps: true },
);

// Dev-server reloads compile the model again.
export const Conversation = mongoose.model("Conversation", conversationSchema, undefined, {
  overwriteModels: true,
});
