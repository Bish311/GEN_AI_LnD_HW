import type { StoredMessage } from "@/features/tutor/turn";

export type Chat = {
  id: string;
  title: string;
  messages: StoredMessage[];
  draft: string;
  pendingPrompt: string | null;
  error: string | null;
};

export type ChatState = { activeId: string | null; order: string[]; chats: Record<string, Chat> };

export type ChatAction =
  | { type: "created"; id: string }
  | { type: "selected"; id: string }
  | { type: "sent"; id: string }
  | { type: "drafted"; id: string; draft: string }
  | { type: "answered"; id: string; response: string }
  | { type: "failed"; id: string; error: string };

export const emptyChatState: ChatState = { activeId: null, order: [], chats: {} };

function updateChat(chat: Chat, action: Exclude<ChatAction, { type: "created" | "selected" }>): Chat {
  if (action.type === "drafted") return { ...chat, draft: action.draft };
  if (action.type === "sent") {
    const prompt = chat.draft.trim();
    if (!prompt || chat.pendingPrompt !== null) return chat;
    const title = chat.messages.length === 0 ? prompt.slice(0, 40) : chat.title;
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
  return { ...state, chats: { ...state.chats, [chat.id]: next } };
}
