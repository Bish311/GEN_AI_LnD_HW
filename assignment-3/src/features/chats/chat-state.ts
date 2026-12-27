import type { StoredMessage } from "@/features/tutor/turn";
import { cutText, savedTitleLength } from "@/lib/cut-text";
import { withoutMarkdown } from "@/lib/without-markdown";

export type Chat = {
  id: string;
  title: string;
  // null: saved on the server and not opened yet.
  messages: StoredMessage[] | null;
  draft: string;
  pendingPrompt: string | null;
  error: string | null;
  saved: boolean;
  loadError: string | null;
};

export type ChatState = {
  activeId: string | null;
  order: string[];
  chats: Record<string, Chat>;
  // Spoken by screen readers. Appended to, so replies that land together are both read.
  notices: string[];
};

export type ChatAction =
  | { type: "created"; id: string }
  | { type: "selected"; id: string }
  | { type: "sent"; id: string }
  | { type: "drafted"; id: string; draft: string }
  | { type: "answered"; id: string; response: string }
  | { type: "failed"; id: string; error: string }
  | { type: "listed"; conversations: { id: string; title: string }[] }
  | { type: "opening"; id: string }
  | { type: "opened"; id: string; messages: StoredMessage[] }
  | { type: "openFailed"; id: string; error: string };

export const emptyChatState: ChatState = { activeId: null, order: [], chats: {}, notices: [] };

function blankChat(id: string): Chat {
  return {
    id,
    title: "New chat",
    messages: [],
    draft: "",
    pendingPrompt: null,
    error: null,
    saved: false,
    loadError: null,
  };
}

function updateChat(chat: Chat, action: Exclude<ChatAction, { type: "created" | "selected" | "listed" }>): Chat {
  if (action.type === "opening") return { ...chat, loadError: null };
  if (action.type === "opened" || action.type === "openFailed") {
    // A late answer to an earlier load must not replace newer messages.
    if (chat.messages !== null) return chat;
    if (action.type === "openFailed") return { ...chat, loadError: action.error };
    return { ...chat, messages: action.messages, loadError: null };
  }
  if (action.type === "drafted") return { ...chat, draft: action.draft };
  if (action.type === "sent") {
    const prompt = chat.draft.trim();
    if (!prompt || chat.pendingPrompt !== null || chat.messages === null) return chat;
    const title = !chat.saved && chat.messages.length === 0 ? cutText(prompt, savedTitleLength) : chat.title;
    return { ...chat, title, draft: "", pendingPrompt: prompt, error: null };
  }
  const prompt = chat.pendingPrompt;
  if (prompt === null || chat.messages === null) return chat;
  if (action.type === "answered") {
    const messages: Chat["messages"] = [
      ...chat.messages,
      { role: "user", content: prompt },
      { role: "assistant", content: action.response },
    ];
    return { ...chat, messages, pendingPrompt: null, saved: true };
  }
  if (chat.draft.trim()) {
    return { ...chat, pendingPrompt: null, error: `${action.error}\nNot sent: ${prompt}` };
  }
  return { ...chat, pendingPrompt: null, error: action.error, draft: prompt };
}

function addNotice(notices: string[], chat: Chat, action: ChatAction, onScreen: boolean): string[] {
  if (action.type === "sent") return [];
  if (action.type === "answered") {
    const reply = withoutMarkdown(action.response);
    return [...notices, onScreen ? `Reply in ${chat.title}: ${reply}` : `New reply in ${chat.title}`];
  }
  // A failure on screen is already announced by its alert.
  if (action.type === "failed" && !onScreen) return [...notices, `Message failed in ${chat.title}`];
  return notices;
}

// Merged, so chats already on screen keep their state.
function addSaved(state: ChatState, conversations: { id: string; title: string }[]): ChatState {
  const order = [...state.order];
  let chats = state.chats;
  for (const { id, title } of conversations) {
    if (Object.hasOwn(chats, id)) continue;
    order.push(id);
    // A computed key makes "__proto__" an ordinary entry; assignment would set the prototype.
    chats = { ...chats, [id]: { ...blankChat(id), title, messages: null, saved: true } };
  }
  return { ...state, order, chats };
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  if (action.type === "listed") return addSaved(state, action.conversations);
  if (action.type === "created") {
    const chat = blankChat(action.id);
    return {
      ...state,
      activeId: chat.id,
      order: [chat.id, ...state.order],
      chats: { ...state.chats, [chat.id]: chat },
    };
  }
  const chat = state.chats[action.id];
  if (!chat) return state;
  if (action.type === "selected") return { ...state, activeId: chat.id };
  const next = updateChat(chat, action);
  if (next === chat) return state;
  const notices = addNotice(state.notices, next, action, chat.id === state.activeId);
  return { ...state, chats: { ...state.chats, [chat.id]: next }, notices };
}
