import { test } from "node:test";
import assert from "node:assert/strict";
import { AIMessage } from "@langchain/core/messages";
import { createApp } from "./app.js";
import { postJson } from "../shared/test-client.js";

function fakeAgent(result) {
  return { async invoke() { if (result instanceof Error) throw result; return result; } };
}

test("expense chat returns final agent text", async () => {
  const app = createApp({ agent: fakeAgent({ messages: [new AIMessage("You spent INR 13,500.")] }) });
  const { status, body } = await postJson(app, "/expenses/chat", { prompt: "How much have I spent?" });
  assert.equal(status, 200);
  assert.deepEqual(body, { response: "You spent INR 13,500." });
});

test("expense chat rejects an empty prompt", async () => {
  const { status } = await postJson(createApp({ agent: fakeAgent(new Error("unused")) }), "/expenses/chat", { prompt: " " });
  assert.equal(status, 400);
});

test("expense chat returns 502 on agent failure or empty answer", async () => {
  for (const result of [new Error("down"), { messages: [new AIMessage("")] }]) {
    const { status } = await postJson(createApp({ agent: fakeAgent(result) }), "/expenses/chat", { prompt: "Hi" });
    assert.equal(status, 502);
  }
});
