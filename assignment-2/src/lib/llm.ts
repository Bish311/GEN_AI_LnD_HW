import { ChatOpenRouter } from "@langchain/openrouter";
import { UpstreamError } from "./errors";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

function requireSetting(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set`);
  return value;
}

function createModel(): ChatOpenRouter {
  const effort = process.env.OPENROUTER_REASONING_EFFORT;
  return new ChatOpenRouter({
    apiKey: requireSetting("OPENROUTER_API_KEY"),
    model: requireSetting("OPENROUTER_MODEL"),
    temperature: 0.2,
    maxTokens: 8192,
    maxRetries: 0,
    ...(effort ? { modelKwargs: { reasoning: { effort } } } : {}),
  });
}

async function callModel(messages: ChatMessage[]) {
  const model = createModel();
  try {
    return await model.invoke(messages, { signal: AbortSignal.timeout(90_000) });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown reason";
    throw new UpstreamError(`Model call failed: ${reason}`);
  }
}

export async function generateText(messages: ChatMessage[]): Promise<string> {
  const reply = await callModel(messages);
  if (reply.response_metadata.finish_reason === "length") {
    throw new UpstreamError("Model reply was cut off at the output limit");
  }
  const text = reply.text.trim();
  if (!text) throw new UpstreamError("Model returned no text");
  return text;
}
