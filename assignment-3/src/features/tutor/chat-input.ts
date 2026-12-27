import { HttpError } from "@/lib/errors";
import { readJson } from "@/lib/http";
import { requireText } from "@/lib/validate";

export function requireConversationId(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(value)) {
    throw new HttpError(400, "conversationId must be 1 to 100 letters, digits, hyphens or underscores");
  }
  return value;
}

export async function readChatInput(request: Request): Promise<{ conversationId: string; prompt: string }> {
  const body = await readJson(request);
  return {
    conversationId: requireConversationId(body.conversationId),
    prompt: requireText(body.prompt, "prompt", 4000),
  };
}
