import { requestJson } from "@/lib/api-client";

export async function sendPrompt(endpoint: string, conversationId: string, prompt: string): Promise<string> {
  const reply = await requestJson<{ response?: unknown } | null>(endpoint, "POST", { conversationId, prompt });
  const response = reply?.response;
  if (typeof response !== "string" || !response) {
    throw new Error("The server sent an unexpected reply. Try again.");
  }
  return response;
}
