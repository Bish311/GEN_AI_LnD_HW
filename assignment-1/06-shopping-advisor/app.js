import { createAgentChatApp } from "../shared/agent-chat.js";

export function createApp({ agent }) {
  return createAgentChatApp({
    path: "/shopping/chat",
    agent,
    failureMessage: "The shopping advisor is unavailable right now. Try again later.",
  });
}
