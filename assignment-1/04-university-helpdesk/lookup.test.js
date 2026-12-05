import { test } from "node:test";
import assert from "node:assert/strict";
import { findUniversityInformation } from "./lookup.js";
import { universityInfoTool } from "./tools.js";
import { HELPDESK_SYSTEM_PROMPT } from "./prompt.js";
import { UNIVERSITY_INFORMATION } from "./university-data.js";

test("lookup matches topics regardless of case and spacing", () => {
  const result = findUniversityInformation("  Attendance ");
  assert.equal(result.found, true);
  assert.match(result.information, /75%/);
});

test("lookup reports unknown topics as not found", () => {
  assert.deepEqual(findUniversityInformation("hostel wifi"), {
    found: false,
    topic: "hostel wifi",
    message: "No information is available for this topic.",
  });
});

test("tool returns the policy for a valid topic", async () => {
  assert.match(await universityInfoTool.invoke({ topic: "library" }), /8 AM to 10 PM/);
});

test("tool rejects a non-string topic", async () => {
  await assert.rejects(universityInfoTool.invoke({ topic: 42 }));
});

test("tool is named get_university_information", () => {
  assert.equal(universityInfoTool.name, "get_university_information");
});

test("system prompt lists topics but not the policy text", () => {
  for (const record of UNIVERSITY_INFORMATION) {
    assert.ok(HELPDESK_SYSTEM_PROMPT.includes(record.topic));
    assert.ok(!HELPDESK_SYSTEM_PROMPT.includes(record.information));
  }
});
