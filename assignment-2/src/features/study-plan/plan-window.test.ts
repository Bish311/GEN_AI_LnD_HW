import { describe, expect, it } from "vitest";
import { HttpError } from "@/lib/errors";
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

  it("counts the deadline by its UTC day", () => {
    expect(planWindow(new Date("2026-12-31T23:30:00-05:00"), 1, now).days).toBe(6);
  });

  it.each(["2026-12-26", "2027-01-26"])("rejects %s with a 400 HttpError", (deadline) => {
    const plan = () => planWindow(new Date(deadline), 1, now);

    expect(plan).toThrow(HttpError);
    expect(plan).toThrow(expect.objectContaining({ status: 400 }));
  });

  it("keeps floating-point noise out of the hours", () => {
    expect(planWindow(new Date("2026-12-29"), 0.7, now).availableHours).toBe(2.1);
  });
});
