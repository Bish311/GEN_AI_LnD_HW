import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, requestJson } from "./api-client";

const replies: Record<string, [number, string]> = {
  "/ok": [200, '{"days":5}'],
  "/stale": [409, '{"error":"Goal changed. Preview again."}'],
  "/html": [500, "<html>Internal error</html>"],
  "/html-ok": [200, "<html></html>"],
  "/no-message": [400, "{}"],
};

let server: Server;
let base: string;

beforeAll(async () => {
  server = createServer(async (request, response) => {
    let sent = "";
    for await (const chunk of request) sent += chunk;
    const [status, body] = replies[request.url ?? ""] ?? [
      200,
      JSON.stringify({ method: request.method, type: request.headers["content-type"], sent }),
    ];
    response.writeHead(status).end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => {
  server.close();
});

describe("requestJson", () => {
  it("returns the parsed body", async () => {
    await expect(requestJson(`${base}/ok`)).resolves.toEqual({ days: 5 });
  });

  it("sends the body as JSON with the given method", async () => {
    await expect(requestJson(`${base}/echo`, "PATCH", { hoursPerDay: 2 })).resolves.toEqual({
      method: "PATCH",
      type: "application/json",
      sent: '{"hoursPerDay":2}',
    });
  });

  it("throws the server's error text and status", async () => {
    const error = await requestJson(`${base}/stale`).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, message: "Goal changed. Preview again." });
  });

  it.each(["/html", "/html-ok", "/no-message"])(
    "throws a plain sentence for %s",
    async (path) => {
      await expect(requestJson(base + path)).rejects.toThrow(
        "The server sent an unexpected reply. Try again.",
      );
    },
  );

  it("throws a plain sentence when the server cannot be reached", async () => {
    await expect(requestJson("http://127.0.0.1:1/x")).rejects.toThrow(
      "Could not reach the server. Check your connection and try again.",
    );
  });
});
