import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fetchConversations, fetchMessages, sendPrompt } from "./chat-api";

let server: Server;
let base: string;

beforeAll(async () => {
  server = createServer(async (request, response) => {
    let sent = "";
    for await (const chunk of request) sent += chunk;
    const saved: Record<string, string> = {
      "/saved": '[{"id":"a","title":"First","updatedAt":"2026-01-01T10:00:00.000Z"}]',
      "/saved/a/messages": '{"conversationId":"a","messages":[{"role":"user","content":"Hi"}]}',
      "/empty/a/messages": "{}",
    };
    const url = request.url ?? "";
    const body = url === "/empty" ? "{}" : (saved[url] ?? JSON.stringify({ response: sent }));
    response.writeHead(200).end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.close();
});

describe("sendPrompt", () => {
  it("posts the conversation ID and prompt, and returns the reply text", async () => {
    await expect(sendPrompt(`${base}/echo`, "a", "Hello")).resolves.toBe(
      '{"conversationId":"a","prompt":"Hello"}',
    );
  });

  it("rejects a success response that carries no reply", async () => {
    await expect(sendPrompt(`${base}/empty`, "a", "Hello")).rejects.toThrow(
      "The server sent an unexpected reply. Try again.",
    );
  });
});

describe("saved chats", () => {
  it("reads the list and one chat's messages", async () => {
    await expect(fetchConversations(`${base}/saved`)).resolves.toMatchObject([{ id: "a", title: "First" }]);
    await expect(fetchMessages(`${base}/saved`, "a")).resolves.toEqual([{ role: "user", content: "Hi" }]);
  });

  it("rejects success responses of the wrong shape", async () => {
    const unexpected = "The server sent an unexpected reply. Try again.";

    await expect(fetchConversations(`${base}/empty`)).rejects.toThrow(unexpected);
    await expect(fetchMessages(`${base}/empty`, "a")).rejects.toThrow(unexpected);
  });
});
