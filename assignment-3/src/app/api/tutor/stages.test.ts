import { beforeEach, describe, expect, it, vi } from "vitest";
import { sharedHistory } from "@/features/tutor/shared-array-memory";
import { UpstreamError } from "@/lib/errors";
import { generateText } from "@/lib/llm";
import { POST as sharedArray } from "./shared-array/route";
import { POST as stateless } from "./stateless/route";

vi.mock("@/lib/llm", () => ({ generateText: vi.fn() }));

const model = vi.mocked(generateText);

function request(body: unknown): Request {
  return new Request("http://localhost/api/tutor", { method: "POST", body: JSON.stringify(body) });
}

function sent(call: number): string[] {
  return model.mock.calls[call][0].map((message) => message.content);
}

beforeEach(() => {
  sharedHistory.length = 0;
  model.mockReset().mockResolvedValue("reply");
});

describe.each([
  ["stateless", stateless],
  ["shared array", sharedArray],
])("%s stage", (_name, post) => {
  it("answers with the conversation ID and the reply", async () => {
    const response = await post(request({ conversationId: "chat-1", prompt: "hi" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ conversationId: "chat-1", response: "reply" });
  });

  it("trims the prompt before applying the 4,000 character limit", async () => {
    const prompt = "x".repeat(4000);
    const response = await post(request({ conversationId: "a".repeat(100), prompt: `  ${prompt}  ` }));

    expect(response.status).toBe(200);
    expect(sent(0).at(-1)).toBe(prompt);
  });

  it.each([
    ["a missing ID", { prompt: "hi" }],
    ["an ID with a space", { conversationId: "a b", prompt: "hi" }],
    ["an ID with outer spaces", { conversationId: " chat-1 ", prompt: "hi" }],
    ["a 101 character ID", { conversationId: "a".repeat(101), prompt: "hi" }],
    ["an ID with a trailing newline", { conversationId: "chat-1\n", prompt: "hi" }],
    ["a blank prompt", { conversationId: "chat-1", prompt: "   " }],
    ["a 4,001 character prompt", { conversationId: "chat-1", prompt: "x".repeat(4001) }],
  ])("rejects %s without calling the model", async (_case, body) => {
    const response = await post(request(body));

    expect(response.status).toBe(400);
    expect(model).not.toHaveBeenCalled();
  });
});

describe("stateless stage", () => {
  it("sends no history on the second call", async () => {
    await stateless(request({ conversationId: "chat-a", prompt: "first" }));
    await stateless(request({ conversationId: "chat-a", prompt: "second" }));

    expect(sent(1)).toHaveLength(2);
    expect(sent(1)).not.toContain("first");
  });
});

describe("shared array stage", () => {
  it("leaks chat A into chat B", async () => {
    await sharedArray(request({ conversationId: "chat-a", prompt: "I prefer JavaScript" }));
    await sharedArray(request({ conversationId: "chat-b", prompt: "Which language?" }));

    expect(model.mock.calls[1][0].slice(1)).toEqual([
      { role: "user", content: "I prefer JavaScript" },
      { role: "assistant", content: "reply" },
      { role: "user", content: "Which language?" },
    ]);
  });

  it("stores nothing when the model fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    model.mockRejectedValueOnce(new UpstreamError("rate limited"));

    const response = await sharedArray(request({ conversationId: "chat-a", prompt: "lost" }));

    expect(response.status).toBe(502);
    expect(sharedHistory).toEqual([]);
  });

  it("keeps the history when the module is loaded again", async () => {
    await sharedArray(request({ conversationId: "chat-a", prompt: "first" }));
    vi.resetModules();
    const reloaded = await import("@/features/tutor/shared-array-memory");

    expect(reloaded.sharedHistory).not.toHaveLength(0);
    expect(reloaded.sharedHistory).toBe(sharedHistory);
  });
});
