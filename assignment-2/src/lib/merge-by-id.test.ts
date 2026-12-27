import { describe, expect, it } from "vitest";
import { mergeById } from "./merge-by-id";

const first = { _id: "1", name: "Bish1" };
const second = { _id: "2", name: "Bishwayan2" };

describe("mergeById", () => {
  it("keeps an item saved while a list was loading", () => {
    expect(mergeById([second], [first])).toEqual([second, first]);
  });

  it("lists an item once when the loaded list already has it", () => {
    expect(mergeById([second], [second, first])).toEqual([second, first]);
  });
});
