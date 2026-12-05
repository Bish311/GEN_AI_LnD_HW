import { test } from "node:test";
import assert from "node:assert/strict";
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { requireText, requireStringArray } from "./validate.js";
import { messageText, finalAgentText, countToolMessages } from "./final-text.js";
import { requireEnv } from "./config.js";

test("requireText accepts a non-blank string field", () => {
  assert.equal(requireText({ name: "Bish1" }, ["name"]), null);
});

test("requireText rejects blank, missing, non-string fields and a missing body", () => {
  for (const body of [{ name: "   " }, {}, { name: 5 }, undefined]) {
    assert.match(requireText(body, ["name"]), /name/);
  }
});

test("requireStringArray accepts an empty array", () => {
  assert.equal(requireStringArray([], "currentSkills"), null);
});

test("requireStringArray rejects mixed arrays and plain strings", () => {
  assert.match(requireStringArray(["Node", 3], "currentSkills"), /currentSkills/);
  assert.match(requireStringArray("Node", "currentSkills"), /currentSkills/);
});

test("messageText trims plain and block content", () => {
  assert.equal(messageText(new AIMessage("  hi ")), "hi");
  assert.equal(messageText(new AIMessage({ content: [{ type: "text", text: "a" }] })), "a");
  assert.equal(messageText(new AIMessage("")), "");
  assert.equal(messageText(undefined), "");
});

test("finalAgentText reads the last message", () => {
  const result = { messages: [new HumanMessage("q"), new AIMessage("answer")] };
  assert.equal(finalAgentText(result), "answer");
});

test("countToolMessages counts tool results by name", () => {
  const result = {
    messages: [
      new AIMessage("x"),
      new ToolMessage({ content: "x", tool_call_id: "1", name: "tavily_search" }),
      new ToolMessage({ content: "y", tool_call_id: "2", name: "other" }),
    ],
  };
  assert.equal(countToolMessages(result, "tavily_search"), 1);
  assert.equal(countToolMessages(result), 2);
});

test("requireEnv throws without printing a value", () => {
  assert.throws(() => requireEnv("WEEK1_SURELY_UNSET_VAR"), /Missing environment variable: WEEK1_SURELY_UNSET_VAR/);
});
