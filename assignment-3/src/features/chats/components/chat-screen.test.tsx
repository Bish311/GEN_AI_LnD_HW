import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Chat } from "../chat-state";
import { ChatTranscript } from "./chat-transcript";
import { ChatWorkspace } from "./chat-workspace";

const chat: Chat = {
  id: "a",
  title: "New chat",
  messages: [],
  draft: "",
  pendingPrompt: null,
  error: null,
  saved: false,
  loadError: null,
};

function transcript(error: string | null): string {
  return renderToStaticMarkup(createElement(ChatTranscript, { chat: { ...chat, error }, messages: [] }));
}

describe("chat screen", () => {
  it("says a new chat has no messages, but not beside a failed first message", () => {
    expect(transcript(null)).toContain("No messages yet");
    expect(transcript("The tutor could not reply.")).not.toContain("No messages yet");
  });

  it("does not ask for a saved chat to be chosen while the list is loading", () => {
    const props = { title: "Saved history", note: "", endpoint: "/api/ai/chat", savedChats: true };
    const html = renderToStaticMarkup(createElement(ChatWorkspace, props));

    expect(html).toContain("Loading saved chats");
    expect(html).not.toContain("Choose a saved chat");
  });
});
