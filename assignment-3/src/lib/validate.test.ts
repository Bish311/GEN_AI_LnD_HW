import { describe, expect, it } from "vitest";
import { requireText } from "./validate";

describe("requireText", () => {
  it("returns the trimmed text", () => {
    expect(requireText("  hi  ", "answer", 2)).toBe("hi");
  });

  it.each(["   ", "", 5, undefined, null])("rejects %j", (value) => {
    expect(() => requireText(value, "answer", 10)).toThrow("answer");
  });

  it("rejects text over the limit", () => {
    expect(() => requireText("abcd", "answer", 3)).toThrow("answer");
  });
});
