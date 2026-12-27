import { describe, expect, it } from "vitest";
import { nonEmptyLines } from "./lines";

describe("nonEmptyLines", () => {
  it("trims each line and drops the blank ones", () => {
    expect(nonEmptyLines("  React \r\n\n   \nbrowser APIs")).toEqual(["React", "browser APIs"]);
    expect(nonEmptyLines("")).toEqual([]);
  });
});
