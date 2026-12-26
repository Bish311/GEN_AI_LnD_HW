import { describe, expect, it } from "vitest";
import { useTestDatabase } from "../../../test/mongo";
import { seedReactGoal } from "./seed-goal";
import { StudyGoal } from "./study-goal";

useTestDatabase();

const now = new Date("2026-12-27T18:45:00Z");

describe("seedReactGoal", () => {
  it("adds the React goal due four days ahead", async () => {
    expect(await seedReactGoal(now)).toBe(true);

    const goal = await StudyGoal.findOne().orFail();
    expect(goal.toObject()).toMatchObject({
      subject: "React",
      topics: ["Hooks", "Routing", "Redux"],
      deadline: new Date("2026-12-31"),
      hoursPerDay: 1.5,
      proficiency: "Beginner",
    });
  });

  it("adds nothing when a React goal exists", async () => {
    await seedReactGoal(now);

    expect(await seedReactGoal(now)).toBe(false);
    expect(await StudyGoal.countDocuments()).toBe(1);
  });
});
