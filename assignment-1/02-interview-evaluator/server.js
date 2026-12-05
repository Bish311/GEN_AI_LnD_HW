import { createApp } from "./app.js";
import { createChatModel } from "../shared/chat-model.js";
import { PORTS } from "../shared/config.js";

createApp({ llm: createChatModel() }).listen(PORTS.a2, () => {
  console.log(`Interview evaluator API listening on http://localhost:${PORTS.a2}`);
});
