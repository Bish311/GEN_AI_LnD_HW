import { describe, expect, it } from "vitest";
import { formatDay, formatSavedDate, isoDay } from "./format";

describe("deadline formatting", () => {
  it("keeps the UTC day late in the day", () => {
    expect(formatDay("2026-12-31T23:30:00.000Z")).toBe("31 Dec 2026");
    expect(isoDay("2026-12-31T23:30:00.000Z")).toBe("2026-12-31");
  });
});

describe("saved date formatting", () => {
  it("shows the time, so two records from one day differ", () => {
    const first = formatSavedDate("2026-12-27T10:00:00.000Z");

    expect(first).toMatch(/\d{2}:\d{2}/);
    expect(formatSavedDate("2026-12-27T10:05:00.000Z")).not.toBe(first);
  });
});
