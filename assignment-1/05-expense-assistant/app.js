import { createAgentChatApp } from "../shared/agent-chat.js";

export function createApp({ agent }) {
  return createAgentChatApp({
    path: "/expenses/chat",
    agent,
    failureMessage: "The expense assistant is unavailable right now. Try again later.",
  });
}
