import { createAgentChatApp } from "../shared/agent-chat.js";

export function createApp({ agent, writeAgent }) {
  return createAgentChatApp({
    path: "/expenses/chat",
    agent,
    failureMessage: "The expense assistant is unavailable right now. Try again later.",
    selectAgent(body) {
      if (body.confirmAddExpense === undefined) {
        return { agent };
      }
      if (typeof body.confirmAddExpense !== "boolean") {
        return { error: "confirmAddExpense must be true or false" };
      }
      return { agent: body.confirmAddExpense ? writeAgent : agent };
    },
  });
}
