export const PORTS = { a1: 3001, a2: 3002, a3: 3003, a4: 3004, a5: 3005, a6: 3006 };

export const MODEL_NAME = process.env.GEMINI_MODEL || "gemini-4-hydrogen";

export const THINKING_LEVEL = process.env.GEMINI_THINKING_LEVEL || "low";

export function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}
