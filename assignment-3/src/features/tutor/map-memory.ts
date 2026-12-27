import type { StoredMessage } from "./turn";

// On globalThis because Next can load a module separately per route.
const store = globalThis as typeof globalThis & { tutorHistories?: Map<string, StoredMessage[]> };
const histories = (store.tutorHistories ??= new Map<string, StoredMessage[]>());

export function getHistory(id: string): StoredMessage[] {
  return structuredClone(histories.get(id) ?? []);
}

// shortcut: in-process and unbounded; trim old turns or use a database before real use.
export function appendTurn(id: string, prompt: string, answer: string): void {
  const history = histories.get(id) ?? [];
  history.push({ role: "user", content: prompt }, { role: "assistant", content: answer });
  histories.set(id, history);
}

export function clearConversation(id: string): void {
  histories.delete(id);
}
