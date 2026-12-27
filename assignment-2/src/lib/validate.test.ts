import { describe, expect, it } from "vitest";
import { requireObjectId, requireText, requireTextList } from "./validate";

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

describe("requireObjectId", () => {
  it("returns a 24 character hex ID", () => {
    expect(requireObjectId("507f1f77bcf86cd799439011", "goalId")).toBe("507f1f77bcf86cd799439011");
  });

  it("returns the ID in lowercase", () => {
    expect(requireObjectId("507F1F77BCF86CD799439011", "goalId")).toBe("507f1f77bcf86cd799439011");
  });

  it.each(["abc", "aaaaaaaaaaaa", 12, undefined])("rejects %j", (value) => {
    expect(() => requireObjectId(value, "goalId")).toThrow("goalId");
  });
});

describe("requireTextList", () => {
  it("returns trimmed items", () => {
    expect(requireTextList([" Hooks ", "Redux"], "topics", 2, 10)).toEqual(["Hooks", "Redux"]);
  });

  it.each([[[]], [["a", "b", "c"]], [["a", " "]], [["a", 1]], [["toolongvalue"]], ["Hooks"]])(
    "rejects %j",
    (value) => {
      expect(() => requireTextList(value, "topics", 2, 10)).toThrow("topics");
    },
  );
});
