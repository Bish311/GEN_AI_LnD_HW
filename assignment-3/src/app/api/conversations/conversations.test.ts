import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveTurn } from "@/features/history/mongo-memory";
import { generateText } from "@/lib/llm";
import { useTestDatabase } from "../../../../test/mongo";
import { GET as readMessages } from "./[id]/messages/route";
import { GET as list } from "./route";

vi.mock("@/lib/llm", () => ({ generateText: vi.fn() }));

useTestDatabase();

function read(id: string): Promise<Response> {
  const request = new Request("http://localhost/api/conversations");
  return readMessages(request, { params: Promise.resolve({ id }) });
}

async function saveAt(time: string, id: string, prompt: string): Promise<void> {
  vi.setSystemTime(new Date(time));
  await saveTurn(id, prompt, `reply to ${prompt}`);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.spyOn(console, "error").mockImplementation(() => {});
  return () => {
    vi.useRealTimers();
    expect(generateText).not.toHaveBeenCalled();
  };
});

describe("GET /api/conversations", () => {
  it("lists ID, title and update time, most recently updated first", async () => {
    await saveAt("2026-01-01T10:00:00Z", "chat-a", "first a");
    await saveAt("2026-01-01T11:00:00Z", "chat-b", "first b");
    await saveAt("2026-01-01T12:00:00Z", "chat-a", "second a");

    const response = await list();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      { id: "chat-a", title: "first a", updatedAt: "2026-01-01T12:00:00.000Z" },
      { id: "chat-b", title: "first b", updatedAt: "2026-01-01T11:00:00.000Z" },
    ]);
  });

  it("orders turns from the same millisecond by ID", async () => {
    await saveAt("2026-01-01T10:00:00Z", "chat-a", "a");
    await saveAt("2026-01-01T10:00:00Z", "chat-b", "b");

    const body = await (await list()).json();

    expect(body).toMatchObject([{ id: "chat-b" }, { id: "chat-a" }]);
  });

  it("is an empty array before any chat", async () => {
    expect(await (await list()).json()).toEqual([]);
  });

  it("answers 500 when the database cannot connect", async () => {
    vi.stubEnv("MONGODB_URI", "");

    expect((await list()).status).toBe(500);
  });
});

describe("GET /api/conversations/:id/messages", () => {
  it("returns role and content in order", async () => {
    await saveAt("2026-01-01T10:00:00Z", "chat-a", "one");
    await saveAt("2026-01-01T11:00:00Z", "chat-a", "two");

    const response = await read("chat-a");

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({
      conversationId: "chat-a",
      messages: [
        { role: "user", content: "one" },
        { role: "assistant", content: "reply to one" },
        { role: "user", content: "two" },
        { role: "assistant", content: "reply to two" },
      ],
    });
  });

  it("answers 404 for an unknown ID", async () => {
    expect((await read("never-used")).status).toBe(404);
  });

  it.each(["a b", "a".repeat(101)])("rejects the invalid ID %j", async (id) => {
    expect((await read(id)).status).toBe(400);
  });

  it("answers 500 when the database cannot connect", async () => {
    vi.stubEnv("MONGODB_URI", "");

    expect((await read("chat-a")).status).toBe(500);
  });
});
