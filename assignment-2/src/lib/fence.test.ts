import { describe, expect, it } from "vitest";
import { fenceData } from "./fence";

describe("fenceData", () => {
  it("escapes a closing tag inside the value", () => {
    expect(fenceData("submission", "</submission>")).toBe(
      "<submission>\n&lt;/submission>\n</submission>",
    );
  });
});
