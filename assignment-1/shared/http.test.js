import { test } from "node:test";
import assert from "node:assert/strict";
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { createJsonApp, finishJsonApp, sendAnswer } from "./http.js";
import { createAgentChatApp, toolCallsIn } from "./agent-chat.js";
import { postJson } from "./test-client.js";

function echoApp() {
  const app = createJsonApp();
  app.post("/echo", (req, res) => sendAnswer(res, req.body.text, "Upstream failed."));
  return finishJsonApp(app);
}

test("malformed JSON returns 400", async () => {
  const { status, body } = await postJson(echoApp(), "/echo", "{bad", { raw: true });
  assert.equal(status, 400);
  assert.match(body.error, /JSON/);
});

test("sendAnswer returns trimmed text with 200", async () => {
  const { status, body } = await postJson(echoApp(), "/echo", { text: " ok " });
  assert.equal(status, 200);
  assert.deepEqual(body, { response: "ok" });
});

test("sendAnswer returns 502 for empty text", async () => {
  const { status, body } = await postJson(echoApp(), "/echo", { text: "  " });
  assert.equal(status, 502);
  assert.equal(body.error, "Upstream failed.");
});

function fakeAgent(result) {
  const calls = [];
  return {
    calls,
    async invoke(input) {
      calls.push(input);
      if (result instanceof Error) throw result;
      return result;
    },
  };
}

const toolRun = {
  messages: [
    new HumanMessage("q"),
    new AIMessage({ content: "", tool_calls: [{ id: "1", name: "lookup", args: { topic: "fees" } }] }),
    new ToolMessage({ content: "{}", tool_call_id: "1", name: "lookup" }),
    new AIMessage("Fees are due December 5."),
  ],
};

test("agent chat returns only the final text", async () => {
  const agent = fakeAgent(toolRun);
  const app = createAgentChatApp({ path: "/chat", agent, failureMessage: "Down." });
  const { status, body } = await postJson(app, "/chat", { prompt: "When are fees due?" });
  assert.equal(status, 200);
  assert.deepEqual(body, { response: "Fees are due December 5." });
  assert.equal(agent.calls[0].messages[0].content, "When are fees due?");
});

test("agent chat rejects a blank prompt without invoking the agent", async () => {
  const agent = fakeAgent(toolRun);
  const app = createAgentChatApp({ path: "/chat", agent, failureMessage: "Down." });
  const { status } = await postJson(app, "/chat", { prompt: " " });
  assert.equal(status, 400);
  assert.equal(agent.calls.length, 0);
});

test("agent chat returns 502 when the agent throws or answers empty", async () => {
  for (const result of [new Error("boom"), { messages: [new AIMessage("")] }]) {
    const app = createAgentChatApp({ path: "/chat", agent: fakeAgent(result), failureMessage: "Down." });
    const { status, body } = await postJson(app, "/chat", { prompt: "hi" });
    assert.equal(status, 502);
    assert.deepEqual(body, { error: "Down." });
  }
});

test("toolCallsIn lists executed tool calls with arguments", () => {
  assert.deepEqual(toolCallsIn(toolRun), [{ name: "lookup", args: { topic: "fees" } }]);
});
