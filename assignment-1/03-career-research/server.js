import { createAgent } from "langchain";
import { TavilySearch } from "@langchain/tavily";
import { createApp } from "./app.js";
import { CAREER_SYSTEM_PROMPT } from "./prompt.js";
import { createChatModel } from "../shared/chat-model.js";
import { PORTS, requireEnv } from "../shared/config.js";
import { logInfo } from "../shared/logger.js";

const search = new TavilySearch({
  maxResults: 5,
  topic: "general",
  searchDepth: "basic",
  tavilyApiKey: requireEnv("TAVILY_API_KEY"),
});

const agent = createAgent({
  model: createChatModel(),
  tools: [search],
  systemPrompt: CAREER_SYSTEM_PROMPT,
});

createApp({ agent }).listen(PORTS.a3, () => {
  logInfo(`Career research API listening on http://localhost:${PORTS.a3}`);
});
