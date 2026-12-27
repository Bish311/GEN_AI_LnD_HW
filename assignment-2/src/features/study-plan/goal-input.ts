import { HttpError } from "@/lib/errors";
import { requireText, requireTextList } from "@/lib/validate";
import { goalStatuses } from "./study-goal";
import { proficiencies } from "./types";

const isoDate = /^(\d{4}-\d{2}-\d{2})(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2}))?$/;

export function requireDate(value: unknown, field: string): Date {
  const match = typeof value === "string" ? isoDate.exec(value) : null;
  if (match) {
    const [text, day] = match;
    const date = new Date(text);
    // The parser rolls 30 February into March, so compare the day back.
    if (!Number.isNaN(date.getTime()) && new Date(day).toISOString().startsWith(day)) return date;
  }
  throw new HttpError(400, `${field} must be a real date as YYYY-MM-DD or a full ISO string`);
}

function requireNumber(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== "number" || value < min || value > max) {
    throw new HttpError(400, `${field} must be a number from ${min} to ${max}`);
  }
  return value;
}

function requireChoice<T extends string>(value: unknown, field: string, choices: readonly T[]): T {
  for (const choice of choices) {
    if (choice === value) return choice;
  }
  throw new HttpError(400, `${field} must be one of ${choices.join(", ")}`);
}

const readers = {
  subject: (value: unknown) => requireText(value, "subject", 120),
  topics: (value: unknown) => requireTextList(value, "topics", 10, 60),
  deadline: (value: unknown) => requireDate(value, "deadline"),
  hoursPerDay: (value: unknown) => requireNumber(value, "hoursPerDay", 0.5, 24),
  proficiency: (value: unknown) => requireChoice(value, "proficiency", proficiencies),
  status: (value: unknown) => requireChoice(value, "status", goalStatuses),
};

export function parseNewGoal(body: Record<string, unknown>) {
  return {
    subject: readers.subject(body.subject),
    topics: readers.topics(body.topics),
    deadline: readers.deadline(body.deadline),
    hoursPerDay: readers.hoursPerDay(body.hoursPerDay),
    proficiency: readers.proficiency(body.proficiency),
  };
}

export function parseGoalChanges(body: Record<string, unknown>) {
  const changes: Record<string, unknown> = {};
  for (const [field, read] of Object.entries(readers)) {
    if (body[field] !== undefined) changes[field] = read(body[field]);
  }
  if (Object.keys(changes).length === 0) {
    throw new HttpError(400, `Send at least one of ${Object.keys(readers).join(", ")}`);
  }
  return changes;
}
