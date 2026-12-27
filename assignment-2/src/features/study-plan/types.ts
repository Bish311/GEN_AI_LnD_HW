export const proficiencies = ["Beginner", "Intermediate", "Advanced"] as const;

export type Goal = {
  _id: string;
  subject: string;
  topics: string[];
  deadline: string;
  hoursPerDay: number;
  proficiency: string;
  updatedAt: string;
};

export type PlanPreview = {
  goalId: string;
  days: number;
  availableHours: number;
  goalVersion: string;
  generatedPlan: string;
};

export type SavedPlan = {
  _id: string;
  goalId: string;
  title: string;
  generatedPlan: string;
  createdAt: string;
};
