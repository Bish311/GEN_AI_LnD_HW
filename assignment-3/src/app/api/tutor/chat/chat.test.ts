import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearConversation, getHistory } from "@/features/tutor/map-memory";
import { tutorPrompt } from "@/features/tutor/tutor-prompt";
import { UpstreamError } from "@/lib/errors";
import { generateText } from "@/lib/llm";
import { DELETE } from "../conversations/[id]/route";
import { POST } from "./route";

vi.mock("@/lib/llm", () => ({ generateText: vi.fn() }));

const model = vi.mocked(generateText);

const system = { role: "system", content: tutorPrompt };
const user = (content: string) => ({ role: "user", content });
const assistant = (content: string) => ({ role: "assistant", content });

function chat(body: unknown): Promise<Response> {
  return POST(new Request("http://localhost/api/tutor/chat", { method: "POST", body: JSON.stringify(body) }));
}

function ask(conversationId: string, prompt: string): Promise<Response> {
  return chat({ conversationId, prompt });
}

function clear(id: string): Promise<Response> {
  const request = new Request("http://localhost/api/tutor/conversations", { method: "DELETE" });
  return DELETE(request, { params: Promise.resolve({ id }) });
}

function lastSent() {
  return model.mock.lastCall?.[0];
}

beforeEach(() => {
  clearConversation("chat-a");
  clearConversation("chat-b");
  model.mockReset().mockImplementation(async (messages) => `reply to ${messages.at(-1)?.content}`);
});

describe("POST /api/tutor/chat", () => {
  it("answers with the conversation ID and the reply", async () => {
    const response = await ask("chat-a", "hi");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ conversationId: "chat-a", response: "reply to hi" });
  });

  it("sends each chat only its own history, in order, with the prompt once", async () => {
    await ask("chat-a", "I prefer JavaScript");
    await ask("chat-b", "I prefer Python");

    await ask("chat-a", "Which language?");
    expect(lastSent()).toEqual([
      system,
      user("I prefer JavaScript"),
      assistant("reply to I prefer JavaScript"),
      user("Which language?"),
    ]);

    await ask("chat-b", "Which language?");
    expect(lastSent()).toEqual([
      system,
      user("I prefer Python"),
      assistant("reply to I prefer Python"),
      user("Which language?"),
    ]);
  });

  it("leaves history unchanged when the model fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await ask("chat-a", "kept");
    model.mockRejectedValueOnce(new UpstreamError("rate limited"));

    const response = await ask("chat-a", "lost");

    expect(response.status).toBe(502);
    expect(getHistory("chat-a")).toEqual([user("kept"), assistant("reply to kept")]);
  });

  it.each([
    ["a missing ID", { prompt: "hi" }],
    ["an empty prompt", { conversationId: "chat-a", prompt: "" }],
  ])("rejects %s without calling the model", async (_case, body) => {
    const response = await chat(body);

    expect(response.status).toBe(400);
    expect(model).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/tutor/conversations/:id", () => {
  it("empties one conversation and leaves the others", async () => {
    await ask("chat-a", "first a");
    await ask("chat-b", "first b");

    const response = await clear("chat-a");

    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
    await ask("chat-a", "again");
    expect(lastSent()).toEqual([system, user("again")]);
    expect(getHistory("chat-b")).toEqual([user("first b"), assistant("reply to first b")]);
  });

  it("answers 204 for an unknown ID", async () => {
    expect((await clear("never-used")).status).toBe(204);
  });

  it.each(["a b", "a".repeat(101)])("rejects the invalid ID %j", async (id) => {
    expect((await clear(id)).status).toBe(400);
  });
});
