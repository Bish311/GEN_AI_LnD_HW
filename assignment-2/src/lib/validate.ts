import { HttpError } from "./errors";

export function requireText(value: unknown, field: string, max: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (!text) throw new HttpError(400, `${field} must be a non-empty string`);
  if (text.length > max) throw new HttpError(400, `${field} must be at most ${max} characters`);
  return text;
}

export function requireObjectId(value: unknown, field: string): string {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value)) {
    throw new HttpError(400, `${field} must be a valid ID`);
  }
  return value.toLowerCase();
}

export function requireTextList(
  value: unknown,
  field: string,
  maxItems: number,
  maxLength: number,
): string[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > maxItems) {
    throw new HttpError(400, `${field} must be a list of 1 to ${maxItems} items`);
  }
  const items: string[] = [];
  for (const item of value) {
    items.push(requireText(item, `Each item in ${field}`, maxLength));
  }
  return items;
}
