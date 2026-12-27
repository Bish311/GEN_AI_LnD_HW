import type { StoredMessage } from "./turn";

// On globalThis because Next can load a module separately per route.
const store = globalThis as typeof globalThis & { sharedHistory?: StoredMessage[] };

// Unsafe on purpose: every conversation shares this one array, so one chat's text reaches another.
export const sharedHistory: StoredMessage[] = (store.sharedHistory ??= []);

export function appendSharedTurn(prompt: string, answer: string): void {
  sharedHistory.push({ role: "user", content: prompt }, { role: "assistant", content: answer });
}
