import { HttpError } from "./errors";

export function requireText(value: unknown, field: string, max: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new HttpError(400, `${field} must be a non-empty string`);
  if (text.length > max) throw new HttpError(400, `${field} must be at most ${max} characters`);
  return text;
}
