import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversationId: { type: String, ref: "Conversation", required: true },
    role: { type: String, required: true, enum: ["user", "assistant"] as const },
    content: { type: String, required: true },
  },
  { timestamps: true },
);

messageSchema.index({ conversationId: 1, createdAt: 1, _id: 1 });

// Dev-server reloads compile the model again.
export const Message = mongoose.model("Message", messageSchema, undefined, { overwriteModels: true });
