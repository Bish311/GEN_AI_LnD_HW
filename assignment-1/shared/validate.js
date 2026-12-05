export function requireText(body, fields) {
  for (const field of fields) {
    const value = body?.[field];
    if (typeof value !== "string" || value.trim() === "") {
      return `${field} must be a non-empty string`;
    }
  }
  return null;
}

export function requireStringArray(value, field) {
  if (!Array.isArray(value)) {
    return `${field} must be an array of strings`;
  }
  for (const item of value) {
    if (typeof item !== "string" || item.trim() === "") {
      return `${field} must contain only non-empty strings`;
    }
  }
  return null;
}
