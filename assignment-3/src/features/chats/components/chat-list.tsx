import { cn } from "@/lib/utils";
import type { ChatState } from "../chat-state";

type ChatListProps = { state: ChatState; markUnsaved: boolean; onSelect: (id: string) => void };

export function ChatList({ state, markUnsaved, onSelect }: ChatListProps) {
  return (
    <ul
      aria-label="Your chats"
      className="-mx-2 flex max-h-27 flex-col gap-0.5 overflow-y-auto p-1 md:-mx-3 md:max-h-none"
    >
      {state.order.map((id) => {
        const chat = state.chats[id];
        const unsaved = markUnsaved && !chat.saved;
        const waiting = chat.pendingPrompt !== null;
        const failed = chat.error !== null;
        return (
          <li key={id}>
            <button
              type="button"
              aria-current={id === state.activeId ? "true" : undefined}
              onClick={() => onSelect(id)}
              className={cn(
                "flex w-full flex-col rounded-md px-2 py-2 text-left text-sm transition-colors",
                id === state.activeId
                  ? "bg-secondary font-semibold text-foreground forced-colors:underline"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <span className="truncate">{chat.title}</span>
              {(unsaved || waiting || failed) && (
                <span className="flex flex-wrap gap-x-3 text-[0.8125rem] font-normal">
                  {unsaved && <span>Not saved</span>}
                  {waiting && <span>Waiting for reply</span>}
                  {failed && <span className="text-destructive">Failed</span>}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
