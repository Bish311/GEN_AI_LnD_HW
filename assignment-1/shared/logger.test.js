import { test } from "node:test";
import assert from "node:assert/strict";
import { logError, logInfo, logToolCall } from "./logger.js";

function capture(stream, action) {
  const lines = [];
  const original = console[stream];
  console[stream] = (line) => lines.push(line);
  try {
    action();
  } finally {
    console[stream] = original;
  }
  return lines;
}

test("logToolCall prints the tool name and JSON arguments", () => {
  assert.deepEqual(capture("log", () => logToolCall("lookup", { topic: "fees" })), ['[tool] lookup {"topic":"fees"}']);
});

test("logInfo and logError tag their lines", () => {
  assert.deepEqual(capture("log", () => logInfo("listening")), ["[info] listening"]);
  assert.deepEqual(capture("error", () => logError("upstream", "timeout")), ["[upstream] timeout"]);
});
