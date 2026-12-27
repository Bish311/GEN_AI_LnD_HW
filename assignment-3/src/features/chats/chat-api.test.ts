import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sendPrompt } from "./chat-api";

let server: Server;
let base: string;

beforeAll(async () => {
  server = createServer(async (request, response) => {
    let sent = "";
    for await (const chunk of request) sent += chunk;
    const body = request.url === "/empty" ? "{}" : JSON.stringify({ response: sent });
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
