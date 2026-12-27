import { describe, expect, it } from "vitest";
import { useTestDatabase } from "../../../test/mongo";
import { InterviewProfile } from "./interview-profile";
import { seedProfiles } from "./seed-profiles";

useTestDatabase();

describe("seedProfiles", () => {
  it("adds a Beginner and an Advanced frontend profile", async () => {
    expect(await seedProfiles()).toBe(2);

    const saved = await InterviewProfile.find().sort({ experienceLevel: 1 });
    expect(saved).toMatchObject([
      { role: "Frontend Developer", experienceLevel: "Advanced" },
      { role: "Frontend Developer", experienceLevel: "Beginner" },
    ]);
  });

  it("adds nothing on a second run", async () => {
    await seedProfiles();

    expect(await seedProfiles()).toBe(0);
    expect(await InterviewProfile.countDocuments()).toBe(2);
  });

  it("adds only the level that is missing", async () => {
    await InterviewProfile.create({
      role: "Frontend Developer",
      experienceLevel: "Beginner",
      topics: ["CSS"],
    });

    expect(await seedProfiles()).toBe(1);
    expect(await InterviewProfile.countDocuments()).toBe(2);
  });
});
