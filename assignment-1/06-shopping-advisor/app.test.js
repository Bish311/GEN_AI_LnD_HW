import { test } from "node:test";
import assert from "node:assert/strict";
import { AIMessage } from "@langchain/core/messages";
import { createApp } from "./app.js";
import { postJson } from "../shared/test-client.js";

function fakeAgent(result) {
  return { async invoke() { if (result instanceof Error) throw result; return result; } };
}

test("shopping chat returns final agent text", async () => {
  const app = createApp({ agent: fakeAgent({ messages: [new AIMessage("The MacBook Air costs INR 90,000.")] }) });
  const { status, body } = await postJson(app, "/shopping/chat", { prompt: "Price of MacBook Air?" });
  assert.equal(status, 200);
  assert.deepEqual(body, { response: "The MacBook Air costs INR 90,000." });
});

test("shopping chat rejects an empty prompt", async () => {
  const { status } = await postJson(createApp({ agent: fakeAgent(new Error("unused")) }), "/shopping/chat", {});
  assert.equal(status, 400);
});

test("shopping chat returns 502 on agent failure or empty answer", async () => {
  for (const result of [new Error("down"), { messages: [new AIMessage("")] }]) {
    const { status } = await postJson(createApp({ agent: fakeAgent(result) }), "/shopping/chat", { prompt: "Hi" });
    assert.equal(status, 502);
  }
});
