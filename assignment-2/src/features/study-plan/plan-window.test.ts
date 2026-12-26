import { describe, expect, it } from "vitest";
import { planWindow } from "./plan-window";

const now = new Date("2026-12-27T18:45:00Z");

describe("planWindow", () => {
  it("counts today and the deadline", () => {
    expect(planWindow(new Date("2026-12-31"), 1.5, now)).toEqual({ days: 5, availableHours: 7.5 });
    expect(planWindow(new Date("2026-12-27"), 1.5, now).days).toBe(1);
  });

  it("allows 30 days and no more", () => {
    expect(planWindow(new Date("2027-01-25"), 1, now).days).toBe(30);
    expect(() => planWindow(new Date("2027-01-26"), 1, now)).toThrow("30 days");
  });

  it("rejects a passed deadline", () => {
    expect(() => planWindow(new Date("2026-12-26"), 1, now)).toThrow("passed");
  });

  it("keeps floating-point noise out of the hours", () => {
    expect(planWindow(new Date("2026-12-29"), 0.7, now).availableHours).toBe(2.1);
  });
});
