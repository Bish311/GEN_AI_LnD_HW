export const experienceLevels = ["Beginner", "Intermediate", "Advanced"] as const;

export type Profile = {
  _id: string;
  role: string;
  experienceLevel: string;
  topics: string[];
};

export type Questions = { _id: string; questionsText: string };

export type Review = {
  _id: string;
  question: string;
  answer: string;
  feedback: string;
  createdAt: string;
};
