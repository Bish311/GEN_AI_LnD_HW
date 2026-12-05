import { createAgent } from "langchain";
import { TavilySearch } from "@langchain/tavily";
import { createApp } from "./app.js";
import { SHOPPING_SYSTEM_PROMPT } from "./prompt.js";
import { catalogueTools } from "./tools.js";
import { createChatModel } from "../shared/chat-model.js";
import { PORTS, requireEnv } from "../shared/config.js";
import { logInfo } from "../shared/logger.js";

const marketSearch = new TavilySearch({
  maxResults: 5,
  topic: "general",
  searchDepth: "basic",
  tavilyApiKey: requireEnv("TAVILY_API_KEY"),
});

const agent = createAgent({
  model: createChatModel(),
  tools: [...catalogueTools, marketSearch],
  systemPrompt: SHOPPING_SYSTEM_PROMPT,
});

createApp({ agent }).listen(PORTS.a6, () => {
  logInfo(`Shopping advisor API listening on http://localhost:${PORTS.a6}`);
});
