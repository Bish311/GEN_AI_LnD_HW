import type { StoredMessage } from "@/features/tutor/turn";
import { cutText } from "@/lib/cut-text";

export type Chat = {
  id: string;
  title: string;
  messages: StoredMessage[];
  draft: string;
  pendingPrompt: string | null;
  error: string | null;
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
  | { type: "failed"; id: string; error: string };

export const emptyChatState: ChatState = { activeId: null, order: [], chats: {}, notices: [] };

function updateChat(chat: Chat, action: Exclude<ChatAction, { type: "created" | "selected" }>): Chat {
  if (action.type === "drafted") return { ...chat, draft: action.draft };
  if (action.type === "sent") {
    const prompt = chat.draft.trim();
    if (!prompt || chat.pendingPrompt !== null) return chat;
    const title = chat.messages.length === 0 ? cutText(prompt, 40) : chat.title;
    return { ...chat, title, draft: "", pendingPrompt: prompt, error: null };
  }
  const prompt = chat.pendingPrompt;
  if (prompt === null) return chat;
  if (action.type === "answered") {
    const messages: Chat["messages"] = [
      ...chat.messages,
      { role: "user", content: prompt },
      { role: "assistant", content: action.response },
    ];
    return { ...chat, messages, pendingPrompt: null };
  }
  if (chat.draft.trim()) {
    return { ...chat, pendingPrompt: null, error: `${action.error}\nNot sent: ${prompt}` };
  }
  return { ...chat, pendingPrompt: null, error: action.error, draft: prompt };
}

function addNotice(notices: string[], chat: Chat, action: ChatAction, onScreen: boolean): string[] {
  if (action.type === "sent") return [];
  if (action.type === "answered") {
    return [...notices, onScreen ? `Reply in ${chat.title}: ${action.response}` : `New reply in ${chat.title}`];
  }
  // A failure on screen is already announced by its alert.
  if (action.type === "failed" && !onScreen) return [...notices, `Message failed in ${chat.title}`];
  return notices;
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  if (action.type === "created") {
    const chat: Chat = {
      id: action.id,
      title: "New chat",
      messages: [],
      draft: "",
      pendingPrompt: null,
      error: null,
    };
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
