import { test } from "node:test";
import assert from "node:assert/strict";
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { buildProfileMessage, CAREER_SYSTEM_PROMPT } from "./prompt.js";
import { createApp, countSuccessfulSearches } from "./app.js";
import { postJson } from "../shared/test-client.js";

const validBody = {
  targetRole: "Backend Developer",
  currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
  experienceLevel: "Fresher",
  location: "India",
};

function searchRun(toolContent, finalText = "Roadmap ...") {
  return {
    messages: [
      new HumanMessage("profile"),
      new AIMessage({ content: "", tool_calls: [{ id: "1", name: "tavily_search", args: { query: "backend developer India" } }] }),
      new ToolMessage({ content: toolContent, tool_call_id: "1", name: "tavily_search" }),
      new AIMessage(finalText),
    ],
  };
}

const goodSearch = JSON.stringify({ results: [{ url: "https://example.com/job", content: "Node.js, SQL" }] });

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

test("profile message marks an empty skill list as beginner", () => {
  assert.match(buildProfileMessage({ ...validBody, currentSkills: [] }), /beginner/);
});

test("roadmap length follows weeksAvailable and defaults to four", () => {
  assert.match(buildProfileMessage({ ...validBody, weeksAvailable: 6 }), /6-week/);
  assert.match(buildProfileMessage(validBody), /4-week/);
});

test("system prompt requires search evidence and real source URLs", () => {
  assert.match(CAREER_SYSTEM_PROMPT, /search/i);
  assert.match(CAREER_SYSTEM_PROMPT, /URL/);
});

test("valid request returns only the final agent text", async () => {
  const agent = fakeAgent(searchRun(goodSearch));
  const { status, body } = await postJson(createApp({ agent }), "/career/analyze", validBody);
  assert.equal(status, 200);
  assert.deepEqual(body, { response: "Roadmap ..." });
  assert.match(agent.calls[0].messages[0].content, /Backend Developer/);
});

test("empty skills array is accepted", async () => {
  const { status } = await postJson(createApp({ agent: fakeAgent(searchRun(goodSearch)) }), "/career/analyze", {
    ...validBody,
    currentSkills: [],
  });
  assert.equal(status, 200);
});

test("invalid profiles are rejected before the agent", async () => {
  const invalidBodies = [
    { ...validBody, targetRole: undefined },
    { ...validBody, currentSkills: "Node" },
    { ...validBody, weeksAvailable: 0 },
    { ...validBody, weeksAvailable: "4" },
    { ...validBody, weeksAvailable: 2.5 },
  ];
  for (const invalid of invalidBodies) {
    const agent = fakeAgent(searchRun(goodSearch));
    const { status } = await postJson(createApp({ agent }), "/career/analyze", invalid);
    assert.equal(status, 400, JSON.stringify(invalid));
    assert.equal(agent.calls.length, 0);
  }
});

test("only error-free search results count as evidence", () => {
  assert.equal(countSuccessfulSearches(searchRun(goodSearch)), 1);
  assert.equal(countSuccessfulSearches(searchRun(JSON.stringify({ error: "Unauthorized" }))), 0);
});

test("answer without successful search evidence returns 502", async () => {
  const noSearch = { messages: [new HumanMessage("profile"), new AIMessage("Learn Docker.")] };
  for (const result of [noSearch, searchRun(JSON.stringify({ error: "Unauthorized" })), new Error("down")]) {
    const { status, body } = await postJson(createApp({ agent: fakeAgent(result) }), "/career/analyze", validBody);
    assert.equal(status, 502);
    assert.match(body.error, /search/i);
  }
});

test("a tool call that errored is not search evidence", () => {
  const run = searchRun("Error: invalid arguments");
  run.messages[2].status = "error";
  assert.equal(countSuccessfulSearches(run), 0);
});
