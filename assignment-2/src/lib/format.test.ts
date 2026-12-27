import { describe, expect, it } from "vitest";
import { formatDay, isoDay } from "./format";

describe("deadline formatting", () => {
  it("keeps the UTC day late in the day", () => {
    expect(formatDay("2026-12-31T23:30:00.000Z")).toBe("31 Dec 2026");
    expect(isoDay("2026-12-31T23:30:00.000Z")).toBe("2026-12-31");
  });
});
