export const submissionStatuses = ["pending", "reviewed"] as const;
export const reviewStatuses = ["draft", "approved"] as const;

export type Criterion = { name: string; description: string };

export type Rubric = {
  _id: string;
  title: string;
  assignmentInstructions: string;
  criteria: Criterion[];
};

export type Submission = {
  _id: string;
  rubricId: string;
  projectName: string;
  summary: string;
  codeExcerpt: string;
  status: (typeof submissionStatuses)[number];
};

export type Review = {
  _id: string;
  draftFeedback: string;
  finalFeedback?: string;
  status: (typeof reviewStatuses)[number];
  createdAt: string;
  updatedAt: string;
};
