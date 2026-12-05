import { createAgentChatApp } from "../shared/agent-chat.js";

export function createApp({ agent }) {
  return createAgentChatApp({
    path: "/helpdesk/chat",
    agent,
    failureMessage: "The helpdesk is unavailable right now. Try again later.",
  });
}
