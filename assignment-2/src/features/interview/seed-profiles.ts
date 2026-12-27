import { InterviewProfile } from "./interview-profile";

const seeds = [
  { role: "Frontend Developer", experienceLevel: "Beginner", topics: ["HTML", "CSS", "JavaScript"] },
  {
    role: "Frontend Developer",
    experienceLevel: "Advanced",
    topics: ["JavaScript", "React", "browser APIs"],
  },
] as const;

export async function seedProfiles(): Promise<number> {
  let added = 0;
  for (const { role, experienceLevel, topics } of seeds) {
    if (await InterviewProfile.exists({ role, experienceLevel })) continue;
    await InterviewProfile.create({ role, experienceLevel, topics: [...topics] });
    added += 1;
  }
  return added;
}
