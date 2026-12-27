import { describe, expect, it } from "vitest";
import { buildTurn, type StoredMessage } from "./turn";

const user = (content: string): StoredMessage => ({ role: "user", content });
const assistant = (content: string): StoredMessage => ({ role: "assistant", content });

describe("buildTurn", () => {
  it("puts the system prompt first, then the history, then the prompt", () => {
    const messages = buildTurn([user("a"), assistant("b")], "c");
    expect(messages.map((m) => m.role)).toEqual(["system", "user", "assistant", "user"]);
    expect(messages.slice(1)).toEqual([user("a"), assistant("b"), user("c")]);
  });

  it("sends only the system prompt and the prompt without history", () => {
    expect(buildTurn([], "c")).toHaveLength(2);
  });
});
