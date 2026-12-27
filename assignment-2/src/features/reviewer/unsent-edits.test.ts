import { describe, expect, it } from "vitest";
import type { Review } from "./types";
import { unsentEdits } from "./unsent-edits";

function review(id: string, changes: Partial<Review> = {}): Review {
  return {
    _id: id,
    draftFeedback: `Draft ${id}`,
    status: "draft",
    createdAt: "",
    updatedAt: "",
    ...changes,
  };
}

const approved = review("b", { status: "approved", finalFeedback: "Approved text" });
const reviews = [review("c"), approved, review("a")];

describe("unsentEdits", () => {
  it("keeps every edit, numbered from the oldest draft", () => {
    const edits = { a: "Typed in the first", c: "Typed in the third" };

    expect(unsentEdits(reviews, edits)).toEqual([
      { number: 3, text: "Typed in the third" },
      { number: 1, text: "Typed in the first" },
    ]);
  });

  it.each([
    ["nothing was typed", {}],
    ["the edit matches its own draft", { a: "Draft a \n" }],
    ["the edit matches the approved text", { b: " Approved text " }],
    ["the editor was emptied", { a: "  " }],
  ])("lists nothing when %s", (_case, edits: Record<string, string>) => {
    expect(unsentEdits(reviews, edits)).toEqual([]);
  });
});
