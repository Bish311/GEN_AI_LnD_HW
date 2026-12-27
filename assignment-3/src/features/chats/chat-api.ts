import type { ConversationSummary } from "@/features/history/mongo-memory";
import type { StoredMessage } from "@/features/tutor/turn";
import { requestJson } from "@/lib/api-client";

const unexpectedReply = "The server sent an unexpected reply. Try again.";

export async function sendPrompt(endpoint: string, conversationId: string, prompt: string): Promise<string> {
  const reply = await requestJson<{ response?: unknown } | null>(endpoint, "POST", { conversationId, prompt });
  const response = reply?.response;
  if (typeof response !== "string" || !response) {
    throw new Error(unexpectedReply);
  }
  return response;
}

export async function fetchConversations(endpoint: string): Promise<Pick<ConversationSummary, "id" | "title">[]> {
  const reply = await requestJson<unknown>(endpoint);
  if (!Array.isArray(reply)) throw new Error(unexpectedReply);
  return reply;
}

export async function fetchMessages(endpoint: string, conversationId: string): Promise<StoredMessage[]> {
  const reply = await requestJson<{ messages?: unknown } | null>(`${endpoint}/${conversationId}/messages`);
  const messages = reply?.messages;
  if (!Array.isArray(messages)) throw new Error(unexpectedReply);
  return messages;
}
