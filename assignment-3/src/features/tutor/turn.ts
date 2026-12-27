import type { ChatMessage } from "@/lib/llm";
import { tutorPrompt } from "./tutor-prompt";

export type StoredMessage = { role: "user" | "assistant"; content: string };

export function buildTurn(history: StoredMessage[], prompt: string): ChatMessage[] {
  return [{ role: "system", content: tutorPrompt }, ...history, { role: "user", content: prompt }];
}
