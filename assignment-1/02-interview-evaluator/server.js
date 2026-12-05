import { createApp } from "./app.js";
import { createChatModel } from "../shared/chat-model.js";
import { PORTS } from "../shared/config.js";
import { logInfo } from "../shared/logger.js";

createApp({ llm: createChatModel() }).listen(PORTS.a2, () => {
  logInfo(`Interview evaluator API listening on http://localhost:${PORTS.a2}`);
});
