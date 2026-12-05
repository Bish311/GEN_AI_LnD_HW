import { ChatGoogle } from "@langchain/google";
import { MODEL_NAME, THINKING_LEVEL, requireEnv } from "./config.js";

export function createChatModel() {
  return new ChatGoogle({
    model: MODEL_NAME,
    apiKey: requireEnv("GEMINI_API_KEY"),
    temperature: 0.2,
    maxOutputTokens: 8192,
    thinkingLevel: THINKING_LEVEL,
  });
}
