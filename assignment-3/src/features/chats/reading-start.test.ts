import { describe, expect, it } from "vitest";
import { readingStart } from "./reading-start";

describe("readingStart", () => {
  it("starts at the question when it leaves room for the reply", () => {
    expect(readingStart("question", "reply", 200, 400)).toBe("question");
  });

  it("starts at the reply when the question fills more than half the box", () => {
    expect(readingStart("question", "reply", 201, 400)).toBe("reply");
  });

  it("stays on a long question that has no reply", () => {
    expect(readingStart("question", null, 900, 400)).toBe("question");
  });
});
