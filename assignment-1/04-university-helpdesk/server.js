import { createAgent } from "langchain";
import { createApp } from "./app.js";
import { HELPDESK_SYSTEM_PROMPT } from "./prompt.js";
import { universityInfoTool } from "./tools.js";
import { createChatModel } from "../shared/chat-model.js";
import { PORTS } from "../shared/config.js";
import { logInfo } from "../shared/logger.js";

const agent = createAgent({
  model: createChatModel(),
  tools: [universityInfoTool],
  systemPrompt: HELPDESK_SYSTEM_PROMPT,
});

createApp({ agent }).listen(PORTS.a4, () => {
  logInfo(`University helpdesk API listening on http://localhost:${PORTS.a4}`);
});
