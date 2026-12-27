import mongoose from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, UpstreamError } from "./errors";
import { handleRoute, readJson } from "./http";

function requestWithBody(body: string): Request {
  return new Request("http://localhost/api", { method: "POST", body });
}

async function failWith(error: Error) {
  const response = await handleRoute(async () => {
    throw error;
  });
  return { status: response.status, body: await response.json() };
}

let logged: unknown[] = [];

beforeEach(() => {
  logged = [];
  vi.spyOn(console, "error").mockImplementation((line) => logged.push(line));
});

describe("handleRoute", () => {
  it("returns the successful response unchanged", async () => {
    const response = await handleRoute(async () => Response.json({ ok: true }, { status: 201 }));
    expect(response.status).toBe(201);
  });

  it("sends an HttpError status and message to the client", async () => {
    expect(await failWith(new HttpError(409, "Stale"))).toEqual({
      status: 409,
      body: { error: "Stale" },
    });
  });

  it("hides provider text behind a 502 and logs it", async () => {
    const { status, body } = await failWith(new UpstreamError("raw provider text"));
    expect(status).toBe(502);
    expect(JSON.stringify(body)).not.toContain("raw provider text");
    expect(logged).toEqual(["[upstream] raw provider text"]);
  });

  it("hides unexpected errors behind a 500 and logs them", async () => {
    const { status, body } = await failWith(new Error("disk on fire"));
    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("disk on fire");
    expect(logged).toEqual(["[server] disk on fire"]);
  });

  it("never logs or returns a connection string", async () => {
    const { status, body } = await failWith(new Error("bad uri mongodb+srv://user:pw@host/db"));
    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("pw@host");
    expect(logged).toEqual(["[server] bad uri [connection string]"]);
  });

  it("logs only the name of a database error", async () => {
    const error = new Error("connect ECONNREFUSED db.internal:27017");
    error.name = "MongooseServerSelectionError";
    await failWith(error);
    expect(logged).toEqual(["[server] MongooseServerSelectionError"]);
  });

  it("keeps rejected values from a Mongoose error out of the log", async () => {
    const Probe = mongoose.model("Probe", new mongoose.Schema({ level: { type: String, enum: ["a"] } }));
    const probe = new Probe({ level: "user-marker-text" });
    const error = await probe.validate().catch((caught: unknown) => caught);
    expect(error).toHaveProperty("message", expect.stringContaining("user-marker-text"));

    await failWith(error as Error);

    expect(logged).toEqual(["[server] ValidationError"]);
  });
});

describe("readJson", () => {
  it("returns a JSON object", async () => {
    await expect(readJson(requestWithBody('{"a":1}'))).resolves.toEqual({ a: 1 });
  });

  it.each(["{bad", "[]", "null", '"text"', ""])("rejects %j with a 400", async (body) => {
    await expect(readJson(requestWithBody(body))).rejects.toMatchObject({ status: 400 });
  });
});
