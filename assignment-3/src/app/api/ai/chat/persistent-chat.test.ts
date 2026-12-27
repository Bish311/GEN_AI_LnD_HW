import mongoose from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Conversation } from "@/features/history/conversation";
import { Message } from "@/features/history/message";
import { loadHistory } from "@/features/history/mongo-memory";
import { tutorPrompt } from "@/features/tutor/tutor-prompt";
import { UpstreamError } from "@/lib/errors";
import { generateText } from "@/lib/llm";
import { useTestDatabase } from "../../../../../test/mongo";
import { GET as readMessages } from "../../conversations/[id]/messages/route";
import { POST } from "./route";

vi.mock("@/lib/llm", () => ({ generateText: vi.fn() }));

useTestDatabase();

const model = vi.mocked(generateText);

const system = { role: "system", content: tutorPrompt };
const user = (content: string) => ({ role: "user", content });
const assistant = (content: string) => ({ role: "assistant", content });

function chat(body: unknown): Promise<Response> {
  return POST(new Request("http://localhost/api/ai/chat", { method: "POST", body: JSON.stringify(body) }));
}

function ask(conversationId: string, prompt: string): Promise<Response> {
  return chat({ conversationId, prompt });
}

async function counts() {
  return [await Conversation.countDocuments(), await Message.countDocuments()];
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  model.mockReset().mockImplementation(async (messages) => `reply to ${messages.at(-1)?.content}`);
});

describe("POST /api/ai/chat", () => {
  it("stores one conversation and two messages on the first turn", async () => {
    const response = await ask("chat-a", "hi");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ conversationId: "chat-a", response: "reply to hi" });
    expect(await counts()).toEqual([1, 2]);
    expect(await loadHistory("chat-a")).toEqual([user("hi"), assistant("reply to hi")]);
  });

  it("adds to the same conversation, keeping the title and moving updatedAt", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-01-01T10:00:00Z") });
    await ask("chat-a", "first");
    vi.setSystemTime(new Date("2026-01-01T11:00:00Z"));

    await ask("chat-a", "second");

    expect(await counts()).toEqual([1, 4]);
    const conversation = await Conversation.findById("chat-a").lean();
    expect(conversation?.title).toBe("first");
    expect(conversation?.createdAt).toEqual(new Date("2026-01-01T10:00:00Z"));
    expect(conversation?.updatedAt).toEqual(new Date("2026-01-01T11:00:00Z"));
    vi.useRealTimers();
  });

  it("sends the stored turns after a reconnect, and none to a different ID", async () => {
    await ask("chat-a", "I prefer JavaScript");
    await mongoose.disconnect();
    await mongoose.connect(process.env.MONGODB_URI ?? "");

    await ask("chat-a", "Which language?");
    expect(model.mock.lastCall?.[0]).toEqual([
      system,
      user("I prefer JavaScript"),
      assistant("reply to I prefer JavaScript"),
      user("Which language?"),
    ]);

    await ask("chat-b", "Which language?");
    expect(model.mock.lastCall?.[0]).toEqual([system, user("Which language?")]);
  });

  it.each([
    ["150 letters", "a".repeat(150), "a".repeat(100)],
    ["a flag at the cut", `${"a".repeat(99)}🇮🇳🇮🇳`, `${"a".repeat(99)}🇮🇳`],
  ])("cuts the title of %s to 100 characters", async (_case, prompt, title) => {
    await ask("chat-a", prompt);

    expect((await Conversation.findById("chat-a").lean())?.title).toBe(title);
  });

  it("stores a reply far longer than a prompt may be", async () => {
    model.mockResolvedValueOnce("x".repeat(100_000));

    expect((await ask("chat-a", "long")).status).toBe(200);
    expect((await loadHistory("chat-a"))[1].content).toHaveLength(100_000);
  });

  it.each([
    ["a missing ID", { prompt: "hi" }],
    ["an empty prompt", { conversationId: "chat-a", prompt: "" }],
  ])("rejects %s without calling the model", async (_case, body) => {
    expect((await chat(body)).status).toBe(400);
    expect(model).not.toHaveBeenCalled();
    expect(await counts()).toEqual([0, 0]);
  });

  it("writes nothing when the model fails", async () => {
    model.mockRejectedValueOnce(new UpstreamError("rate limited"));

    expect((await ask("chat-a", "lost")).status).toBe(502);
    expect(await counts()).toEqual([0, 0]);
  });

  it("answers 500 without calling the model when the database cannot connect", async () => {
    vi.stubEnv("MONGODB_URI", "");

    expect((await ask("chat-a", "hi")).status).toBe(500);
    expect(model).not.toHaveBeenCalled();
  });

  it("answers 500 without calling the model when the history read fails", async () => {
    vi.spyOn(Message, "find").mockImplementationOnce(() => {
      throw new Error("read failed");
    });

    expect((await ask("chat-a", "hi")).status).toBe(500);
    expect(model).not.toHaveBeenCalled();
    expect(await counts()).toEqual([0, 0]);
  });

  it("answers 500 when the messages fail to save, leaving a readable empty conversation", async () => {
    vi.spyOn(Message, "insertMany").mockRejectedValueOnce(new Error("write failed"));

    expect((await ask("chat-a", "hi")).status).toBe(500);
    expect(await counts()).toEqual([1, 0]);

    const request = new Request("http://localhost/api/conversations/chat-a/messages");
    const response = await readMessages(request, { params: Promise.resolve({ id: "chat-a" }) });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ conversationId: "chat-a", messages: [] });
  });
});

describe("message storage", () => {
  it("reads by creation time, then by _id", async () => {
    // The compound index already returns this order, which would hide a missing sort.
    await Message.init();
    await Message.collection.dropIndexes();
    const early = new Date("2026-01-01T10:00:00Z");
    const record = (hex: string, createdAt: Date, content: string) => ({
      _id: new mongoose.Types.ObjectId(hex.repeat(24)),
      conversationId: "chat-a",
      role: "user",
      content,
      createdAt,
    });
    await Message.collection.insertMany([
      record("b", early, "second"),
      record("a", early, "first"),
      record("0", new Date("2026-01-01T11:00:00Z"), "third"),
    ]);

    expect(await loadHistory("chat-a")).toEqual([user("first"), user("second"), user("third")]);
  });

  it("has the compound index", async () => {
    await Message.createIndexes();
    const indexes = JSON.stringify(await Message.collection.indexes());

    expect(indexes).toContain('"key":{"conversationId":1,"createdAt":1,"_id":1}');
  });
});
