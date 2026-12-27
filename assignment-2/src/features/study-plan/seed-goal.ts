import { StudyGoal } from "./study-goal";

export async function seedReactGoal(now: Date): Promise<boolean> {
  if (await StudyGoal.exists({ subject: "React" })) return false;
  const deadline = new Date(now.toISOString().slice(0, 10));
  deadline.setUTCDate(deadline.getUTCDate() + 4);
  await StudyGoal.create({
    subject: "React",
    topics: ["Hooks", "Routing", "Redux"],
    deadline,
    hoursPerDay: 1.5,
    proficiency: "Beginner",
  });
  return true;
}
