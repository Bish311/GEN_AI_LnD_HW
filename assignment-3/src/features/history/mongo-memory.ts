import type { StoredMessage } from "@/features/tutor/turn";
import { Conversation } from "./conversation";
import { Message } from "./message";

export type ConversationSummary = { id: string; title: string; updatedAt: Date };

// Whole graphemes, so an emoji or flag at the cut stays intact.
function titleFrom(prompt: string): string {
  const characters = Array.from(new Intl.Segmenter().segment(prompt), (part) => part.segment);
  return characters.slice(0, 100).join("");
}

// shortcut: every turn is loaded and sent to the model; trim or summarise before chats grow long.
export async function loadHistory(id: string): Promise<StoredMessage[]> {
  const records = await Message.find({ conversationId: id })
    .sort({ createdAt: 1, _id: 1 })
    .select("role content")
    .lean();
  const history: StoredMessage[] = [];
  for (const { role, content } of records) history.push({ role, content });
  return history;
}

// Not atomic: a failed message write leaves the conversation without this turn.
export async function saveTurn(id: string, prompt: string, answer: string): Promise<void> {
  await Conversation.updateOne({ _id: id }, { $setOnInsert: { title: titleFrom(prompt) } }, { upsert: true });
  await Message.insertMany([
    { conversationId: id, role: "user", content: prompt },
    { conversationId: id, role: "assistant", content: answer },
  ]);
}

export async function listConversations(): Promise<ConversationSummary[]> {
  const records = await Conversation.find().sort({ updatedAt: -1, _id: -1 }).select("title updatedAt").lean();
  const conversations: ConversationSummary[] = [];
  for (const { _id, title, updatedAt } of records) conversations.push({ id: _id, title, updatedAt });
  return conversations;
}

export async function readConversation(id: string): Promise<StoredMessage[] | null> {
  if (!(await Conversation.exists({ _id: id }))) return null;
  return loadHistory(id);
}
