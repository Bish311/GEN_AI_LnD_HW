import { beforeEach, describe, expect, it, vi } from "vitest";
import { appendTurn, clearConversation, getHistory } from "./map-memory";

const firstTurn = [
  { role: "user", content: "question" },
  { role: "assistant", content: "answer" },
];

beforeEach(() => {
  clearConversation("chat-a");
  clearConversation("chat-b");
  appendTurn("chat-a", "question", "answer");
});

describe("map memory", () => {
  it("keeps each conversation apart and starts unknown IDs empty", () => {
    expect(getHistory("chat-a")).toEqual(firstTurn);
    expect(getHistory("chat-b")).toEqual([]);
  });

  it("returns a copy that cannot change stored history", () => {
    const copy = getHistory("chat-a");
    copy[0].content = "edited";
    copy.push({ role: "user", content: "extra" });

    expect(getHistory("chat-a")).toEqual(firstTurn);
  });

  it("keeps the history when the module is loaded again", async () => {
    vi.resetModules();
    const reloaded = await import("./map-memory");

    expect(reloaded.getHistory).not.toBe(getHistory);
    expect(reloaded.getHistory("chat-a")).toEqual(firstTurn);
  });
});
