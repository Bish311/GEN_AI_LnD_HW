import { cn } from "@/lib/utils";
import type { ChatState } from "../chat-state";

type ChatListProps = { state: ChatState; markUnsaved: boolean; onSelect: (id: string) => void };

export function ChatList({ state, markUnsaved, onSelect }: ChatListProps) {
  return (
    <ul aria-label="Your chats" className="flex max-h-36 flex-col gap-1 overflow-y-auto p-1 lg:max-h-none">
      {state.order.map((id) => {
        const chat = state.chats[id];
        return (
          <li key={id}>
            <button
              type="button"
              aria-current={id === state.activeId ? "true" : undefined}
              onClick={() => onSelect(id)}
              className={cn(
                "flex w-full items-baseline justify-between gap-2 rounded-md px-3 py-2.5 text-left text-sm",
                "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                id === state.activeId ? "bg-muted font-semibold" : "hover:bg-muted",
              )}
            >
              <span className="min-w-0 flex-1 truncate">{chat.title}</span>
              {markUnsaved && !chat.saved && <span className="shrink-0 text-muted-foreground">Not saved</span>}
              {chat.pendingPrompt !== null && <span className="shrink-0 text-muted-foreground">Waiting</span>}
              {chat.error !== null && <span className="shrink-0 text-destructive">Failed</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
